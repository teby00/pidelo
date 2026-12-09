import type {
	CartItemView,
	CartRepository,
	CartView,
	VariantSaleState,
} from "@repo/application";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "../client";
import { business, cart, cartItems, products, variants } from "../schema";

const availableForVariantSql = sql<number>`coalesce((
	select sum(greatest(
		coalesce(inv.quantity_on_hand, 0) - coalesce(inv.quantity_reserved, 0),
		0
	))
	from inventory_items inv
	where inv.variant_id = "variants"."id"
), 0)::int`;

const firstImageSql = sql<string | null>`(
	select img.url
	from images img
	where img.product_id = "products"."id"
	order by img.position asc
	limit 1
)`;

const optionLabelsSql = sql<string[]>`coalesce((
	select array_agg(ov.value order by o.position)
	from variant_option_values vov
	inner join option_values ov on ov.id = vov.option_values_id
	inner join options o on o.id = ov.option_id
	where vov.variant_id = "variants"."id"
), '{}'::text[])`;

async function ensureCart(userId: string): Promise<string> {
	await db.insert(cart).values({ userId }).onConflictDoNothing();
	const [row] = await db
		.select({ id: cart.id })
		.from(cart)
		.where(eq(cart.userId, userId))
		.limit(1);

	if (!row) {
		throw new Error("No se pudo crear el carrito.");
	}

	return row.id;
}

async function cartIdForUser(userId: string): Promise<string | null> {
	const [row] = await db
		.select({ id: cart.id })
		.from(cart)
		.where(eq(cart.userId, userId))
		.limit(1);
	return row?.id ?? null;
}

function normalizeLabels(value: string[] | string | null): string[] {
	if (Array.isArray(value)) return value;
	if (typeof value === "string" && value.length > 0) {
		return value
			.replace(/^\{|\}$/g, "")
			.split(",")
			.filter(Boolean);
	}
	return [];
}

export const cartRepository: CartRepository = {
	async get(userId): Promise<CartView> {
		const rows = await db
			.select({
				id: cartItems.id,
				variantId: variants.id,
				productId: products.id,
				productTitle: products.title,
				productSlug: products.slug,
				variantSku: variants.sku,
				organizationId: products.organizationId,
				organizationName: sql<string>`(
					select org.name from organization org
					where org.id = ${products.organizationId}
				)`,
				unitPriceCents: variants.priceCents,
				weightGrams: variants.weightGrams,
				quantity: cartItems.quantity,
				availableStock: availableForVariantSql,
				imageUrl: firstImageSql,
				optionLabels: optionLabelsSql,
			})
			.from(cartItems)
			.innerJoin(cart, eq(cartItems.cartId, cart.id))
			.innerJoin(variants, eq(cartItems.variantId, variants.id))
			.innerJoin(products, eq(variants.productId, products.id))
			.where(eq(cart.userId, userId))
			.orderBy(asc(cartItems.createdAt));

		const items: CartItemView[] = rows.map((row) => ({
			...row,
			organizationName: row.organizationName ?? "",
			imageUrl: row.imageUrl ?? null,
			optionLabels: normalizeLabels(row.optionLabels),
		}));

		return {
			items,
			subtotalCents: items.reduce(
				(total, item) => total + item.unitPriceCents * item.quantity,
				0,
			),
			totalWeightGrams: items.reduce(
				(total, item) => total + item.weightGrams * item.quantity,
				0,
			),
			currency: "CUP",
		};
	},

	async addItem(input) {
		const cartId = await ensureCart(input.userId);

		await db.transaction(async (tx) => {
			const [existing] = await tx
				.select({ id: cartItems.id, quantity: cartItems.quantity })
				.from(cartItems)
				.where(
					and(
						eq(cartItems.cartId, cartId),
						eq(cartItems.variantId, input.variantId),
					),
				)
				.limit(1);

			if (existing) {
				await tx
					.update(cartItems)
					.set({ quantity: existing.quantity + input.quantity })
					.where(eq(cartItems.id, existing.id));
				return;
			}

			await tx.insert(cartItems).values({
				cartId,
				variantId: input.variantId,
				quantity: input.quantity,
			});
		});
	},

	async setItemQuantity(input) {
		const cartId = await cartIdForUser(input.userId);
		if (!cartId) return;

		await db
			.update(cartItems)
			.set({ quantity: input.quantity })
			.where(and(eq(cartItems.id, input.itemId), eq(cartItems.cartId, cartId)));
	},

	async removeItem(input) {
		const cartId = await cartIdForUser(input.userId);
		if (!cartId) return;

		await db
			.delete(cartItems)
			.where(and(eq(cartItems.id, input.itemId), eq(cartItems.cartId, cartId)));
	},

	async getVariantSaleState(variantId): Promise<VariantSaleState | null> {
		const [row] = await db
			.select({
				variantId: variants.id,
				organizationId: products.organizationId,
				productDeletedAt: products.deletedAt,
				businessStatus: business.status,
				availableStock: sql<number>`coalesce((
					select sum(greatest(
						coalesce(inv.quantity_on_hand, 0) - coalesce(inv.quantity_reserved, 0),
						0
					))
					from inventory_items inv
					where inv.variant_id = "variants"."id"
				), 0)::int`,
			})
			.from(variants)
			.innerJoin(products, eq(variants.productId, products.id))
			.leftJoin(business, eq(business.organizationId, products.organizationId))
			.where(eq(variants.id, variantId))
			.limit(1);

		if (!row) return null;

		return {
			variantId: row.variantId,
			organizationId: row.organizationId,
			productDeletedAt: row.productDeletedAt,
			businessApproved: row.businessStatus === "approved",
			availableStock: row.availableStock,
		};
	},
};
