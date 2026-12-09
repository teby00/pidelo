import { createId } from "@paralleldrive/cuid2";
import type {
	CatalogRepository,
	CategorySummary,
	CreateProductInput,
	ProductDetail,
	ProductListItem,
	ProductVariantInput,
} from "@repo/application";
import {
	ConflictError,
	NotFoundError,
	slugify,
	ValidationError,
} from "@repo/domain";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { type DrizzleTransaction, db } from "../client";
import {
	category,
	images,
	inventoryItems,
	inventoryMovements,
	options,
	optionValues,
	products,
	variantOptionValues,
	variants,
} from "../schema";

function normalizeLabel(value: string): string {
	return value.trim().toLowerCase();
}

async function uniqueProductSlug(
	tx: DrizzleTransaction,
	base: string,
): Promise<string> {
	const root = (slugify(base).slice(0, 50) || "producto").replace(/-+$/, "");
	let candidate = root;
	let suffix = 2;

	while (true) {
		const [existing] = await tx
			.select({ id: products.id })
			.from(products)
			.where(eq(products.slug, candidate))
			.limit(1);

		if (!existing) return candidate;
		candidate = `${root}-${suffix}`.slice(0, 60);
		suffix += 1;
	}
}

async function uniqueSku(
	tx: DrizzleTransaction,
	base: string,
): Promise<string> {
	const root = (slugify(base).slice(0, 24) || "sku").replace(/-+$/, "");
	let candidate = `${root}-${createId().slice(0, 4)}`;

	while (true) {
		const [existing] = await tx
			.select({ id: variants.id })
			.from(variants)
			.where(eq(variants.sku, candidate))
			.limit(1);

		if (!existing) return candidate;
		candidate = `${root}-${createId().slice(0, 6)}`.slice(0, 30);
	}
}

async function insertVariant(
	tx: DrizzleTransaction,
	productId: string,
	productSlug: string,
	variant: ProductVariantInput,
	optionValueIds: Map<string, string>,
): Promise<string> {
	const label = variant.optionValues.map((value) => value.value).join("-");
	const sku = await uniqueSku(
		tx,
		variant.sku ?? `${productSlug}-${label || "base"}`,
	);

	const [created] = await tx
		.insert(variants)
		.values({
			sku,
			priceCents: variant.priceCents,
			weightGrams: variant.weightGrams,
			productId,
		})
		.returning({ id: variants.id });

	if (!created) {
		throw new Error("No se pudo crear la variante.");
	}

	for (const optionValue of variant.optionValues) {
		const key = `${normalizeLabel(optionValue.option)}:${normalizeLabel(
			optionValue.value,
		)}`;
		const optionValueId = optionValueIds.get(key);

		if (!optionValueId) {
			throw new ValidationError(
				`La opción "${optionValue.option}: ${optionValue.value}" no existe en el producto.`,
			);
		}

		await tx.insert(variantOptionValues).values({
			optionValuesId: optionValueId,
			variantId: created.id,
		});
	}

	if (variant.image) {
		const firstOptionValue = variant.optionValues[0];
		const optionValueId = firstOptionValue
			? optionValueIds.get(
					`${normalizeLabel(firstOptionValue.option)}:${normalizeLabel(
						firstOptionValue.value,
					)}`,
				)
			: undefined;

		await tx.insert(images).values({
			url: variant.image.url,
			publicId: variant.image.publicId,
			productId,
			optionValueId: optionValueId ?? null,
			position: variant.image.position ?? 0,
		});
	}

	return created.id;
}

async function assertProductOwnership(
	productId: string,
	organizationId: string,
): Promise<{ slug: string; deletedAt: Date | null }> {
	const [product] = await db
		.select({
			slug: products.slug,
			deletedAt: products.deletedAt,
		})
		.from(products)
		.where(
			and(
				eq(products.id, productId),
				eq(products.organizationId, organizationId),
			),
		)
		.limit(1);

	if (!product) {
		throw new NotFoundError("Producto no encontrado.");
	}

	return product;
}

async function assertVariantOwnership(
	variantId: string,
	organizationId: string,
): Promise<void> {
	const [variant] = await db
		.select({ id: variants.id })
		.from(variants)
		.innerJoin(products, eq(variants.productId, products.id))
		.where(
			and(
				eq(variants.id, variantId),
				eq(products.organizationId, organizationId),
			),
		)
		.limit(1);

	if (!variant) {
		throw new NotFoundError("Variante no encontrada.");
	}
}

export const catalogRepository: CatalogRepository = {
	async listCategories(): Promise<CategorySummary[]> {
		return db
			.select({ id: category.id, title: category.title, slug: category.slug })
			.from(category)
			.orderBy(asc(category.title));
	},

	async listVariantsByOrganization(organizationId) {
		const rows = await db
			.select({
				variantId: variants.id,
				productId: products.id,
				productTitle: products.title,
				sku: variants.sku,
				priceCents: variants.priceCents,
				weightGrams: variants.weightGrams,
				deletedAt: products.deletedAt,
				availableStock: sql<number>`coalesce(sum(greatest(coalesce(${inventoryItems.quantityOnHand}, 0) - coalesce(${inventoryItems.quantityReserved}, 0), 0)), 0)::int`,
			})
			.from(variants)
			.innerJoin(products, eq(variants.productId, products.id))
			.leftJoin(
				inventoryItems,
				and(
					eq(inventoryItems.variantId, variants.id),
					eq(inventoryItems.organizationId, organizationId),
				),
			)
			.where(eq(products.organizationId, organizationId))
			.groupBy(
				variants.id,
				products.id,
				products.title,
				variants.sku,
				variants.priceCents,
				variants.weightGrams,
				products.deletedAt,
			)
			.orderBy(asc(products.title), asc(variants.sku));

		return rows;
	},

	async listProductsByOrganization(organizationId) {
		const firstImageSubquery = db
			.select({ url: images.url })
			.from(images)
			.where(eq(images.productId, products.id))
			.orderBy(asc(images.position))
			.limit(1);

		const rows = await db
			.select({
				id: products.id,
				title: products.title,
				slug: products.slug,
				description: products.description,
				priceCents: products.priceCents,
				categoryId: products.categoryId,
				categoryTitle: category.title,
				deletedAt: products.deletedAt,
				imageUrl: sql<string | null>`(${firstImageSubquery})`,
			})
			.from(products)
			.leftJoin(category, eq(products.categoryId, category.id))
			.where(eq(products.organizationId, organizationId))
			.orderBy(desc(products.createdAt));

		const stockRows = await db
			.select({
				productId: variants.productId,
				variantsCount: sql<number>`count(*)::int`,
				availableStock: sql<number>`coalesce(sum(greatest(coalesce(${inventoryItems.quantityOnHand}, 0) - coalesce(${inventoryItems.quantityReserved}, 0), 0)), 0)::int`,
			})
			.from(variants)
			.innerJoin(products, eq(variants.productId, products.id))
			.leftJoin(
				inventoryItems,
				and(
					eq(inventoryItems.variantId, variants.id),
					eq(inventoryItems.organizationId, organizationId),
				),
			)
			.where(eq(products.organizationId, organizationId))
			.groupBy(variants.productId);

		const stockByProduct = new Map(
			stockRows.map((row) => [row.productId, row]),
		);

		return rows.map((row): ProductListItem => {
			const stock = stockByProduct.get(row.id);
			return {
				...row,
				categoryTitle: row.categoryTitle,
				variantsCount: stock?.variantsCount ?? 0,
				availableStock: stock?.availableStock ?? 0,
			};
		});
	},

	async getProduct(organizationId, productId): Promise<ProductDetail | null> {
		const [product] = await db
			.select({
				id: products.id,
				organizationId: products.organizationId,
				title: products.title,
				slug: products.slug,
				description: products.description,
				priceCents: products.priceCents,
				categoryId: products.categoryId,
				deletedAt: products.deletedAt,
			})
			.from(products)
			.where(
				and(
					eq(products.id, productId),
					eq(products.organizationId, organizationId),
				),
			)
			.limit(1);

		if (!product) return null;

		const variantRows = await db
			.select({
				id: variants.id,
				sku: variants.sku,
				priceCents: variants.priceCents,
				weightGrams: variants.weightGrams,
				availableStock: sql<number>`coalesce((
          select sum(greatest(coalesce(${inventoryItems.quantityOnHand}, 0) - coalesce(${inventoryItems.quantityReserved}, 0), 0))
          from ${inventoryItems}
          where "inventory_items"."variant_id" = "variants"."id"
            and ${inventoryItems.organizationId} = ${organizationId}
        ), 0)::int`,
			})
			.from(variants)
			.where(eq(variants.productId, productId))
			.orderBy(asc(variants.sku));

		return { ...product, variants: variantRows };
	},

	async categoryExists(categoryId) {
		const [row] = await db
			.select({ id: category.id })
			.from(category)
			.where(eq(category.id, categoryId))
			.limit(1);
		return Boolean(row);
	},

	async createProduct(input: CreateProductInput) {
		return db.transaction(async (tx) => {
			const slug = await uniqueProductSlug(tx, input.title);

			const [product] = await tx
				.insert(products)
				.values({
					title: input.title,
					slug,
					description: input.description,
					priceCents: input.priceCents,
					categoryId: input.categoryId,
					organizationId: input.organizationId,
				})
				.returning({ id: products.id });

			if (!product) {
				throw new Error("No se pudo crear el producto.");
			}

			const optionValueIds = new Map<string, string>();

			for (const [index, option] of input.options.entries()) {
				const name = option.name.trim();
				const [createdOption] = await tx
					.insert(options)
					.values({ name, position: index, productId: product.id })
					.returning({ id: options.id });

				if (!createdOption) {
					throw new Error("No se pudo crear la opción.");
				}

				for (const value of option.values) {
					const trimmed = value.trim();
					const [createdValue] = await tx
						.insert(optionValues)
						.values({ value: trimmed, optionId: createdOption.id })
						.returning({ id: optionValues.id });

					if (createdValue) {
						optionValueIds.set(
							`${normalizeLabel(name)}:${normalizeLabel(trimmed)}`,
							createdValue.id,
						);
					}
				}
			}

			for (const [index, image] of input.images.entries()) {
				await tx.insert(images).values({
					url: image.url,
					publicId: image.publicId,
					productId: product.id,
					position: image.position ?? index,
				});
			}

			for (const variant of input.variants) {
				await insertVariant(tx, product.id, slug, variant, optionValueIds);
			}

			return { id: product.id };
		});
	},

	async updateProductDetails(input) {
		await assertProductOwnership(input.productId, input.organizationId);

		await db
			.update(products)
			.set({
				title: input.title,
				description: input.description,
				categoryId: input.categoryId,
			})
			.where(
				and(
					eq(products.id, input.productId),
					eq(products.organizationId, input.organizationId),
				),
			);
	},

	async updateVariant(input) {
		await assertVariantOwnership(input.variantId, input.organizationId);

		await db
			.update(variants)
			.set({
				priceCents: input.priceCents,
				weightGrams: input.weightGrams,
			})
			.where(eq(variants.id, input.variantId));
	},

	async addVariant(input) {
		const product = await assertProductOwnership(
			input.productId,
			input.organizationId,
		);

		if (product.deletedAt) {
			throw new ConflictError(
				"No se pueden añadir variantes a un producto eliminado.",
			);
		}

		const optionRows = await db
			.select({
				optionName: options.name,
				valueName: optionValues.value,
				optionValueId: optionValues.id,
			})
			.from(options)
			.innerJoin(optionValues, eq(optionValues.optionId, options.id))
			.where(eq(options.productId, input.productId));

		const optionValueIds = new Map(
			optionRows.map((row) => [
				`${normalizeLabel(row.optionName)}:${normalizeLabel(row.valueName)}`,
				row.optionValueId,
			]),
		);

		return db.transaction(async (tx) => {
			const id = await insertVariant(
				tx,
				input.productId,
				product.slug,
				input.variant,
				optionValueIds,
			);
			return { id };
		});
	},

	async removeVariant(input) {
		await assertVariantOwnership(input.variantId, input.organizationId);

		const [inventory] = await db
			.select({ id: inventoryItems.id })
			.from(inventoryItems)
			.where(eq(inventoryItems.variantId, input.variantId))
			.limit(1);

		const [movement] = await db
			.select({ id: inventoryMovements.id })
			.from(inventoryMovements)
			.where(eq(inventoryMovements.variantId, input.variantId))
			.limit(1);

		if (inventory || movement) {
			throw new ConflictError(
				"La variante tiene historial de inventario y no puede eliminarse.",
			);
		}

		await db.delete(variants).where(eq(variants.id, input.variantId));
	},

	async softDeleteProduct(input) {
		await assertProductOwnership(input.productId, input.organizationId);

		await db
			.update(products)
			.set({ deletedAt: new Date() })
			.where(
				and(
					eq(products.id, input.productId),
					eq(products.organizationId, input.organizationId),
				),
			);

		const [stock] = await db
			.select({
				total: sql<number>`coalesce(sum(${inventoryItems.quantityOnHand}), 0)::int`,
			})
			.from(inventoryItems)
			.innerJoin(variants, eq(inventoryItems.variantId, variants.id))
			.where(
				and(
					eq(variants.productId, input.productId),
					eq(inventoryItems.organizationId, input.organizationId),
				),
			);

		return { hasStock: (stock?.total ?? 0) > 0 };
	},

	async restoreProduct(input) {
		await assertProductOwnership(input.productId, input.organizationId);

		await db
			.update(products)
			.set({ deletedAt: null })
			.where(
				and(
					eq(products.id, input.productId),
					eq(products.organizationId, input.organizationId),
				),
			);
	},
};
