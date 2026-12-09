import type {
	CategorySummary,
	StorefrontFilters,
	StorefrontProductDetail,
	StorefrontProductSummary,
	StorefrontRepository,
	StorefrontVariant,
} from "@repo/application";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../client";
import {
	business,
	category,
	images,
	options,
	optionValues,
	products,
	variantOptionValues,
	variants,
} from "../schema";

const availableStockSql = sql<number>`coalesce((
	select sum(greatest(
		coalesce(inv.quantity_on_hand, 0) - coalesce(inv.quantity_reserved, 0),
		0
	))
	from inventory_items inv
	inner join variants v on v.id = inv.variant_id
	where v.product_id = "products"."id"
), 0)::int`;

const firstImageSql = sql<string | null>`(
	select img.url
	from images img
	where img.product_id = "products"."id"
	order by img.position asc
	limit 1
)`;

function buildConditions(filters: StorefrontFilters) {
	const conditions = [
		eq(business.status, "approved"),
		sql`${products.deletedAt} is null`,
	];

	const query = filters.query?.trim();
	if (query) {
		const pattern = `%${query}%`;
		conditions.push(
			sql`(
				to_tsvector('spanish', ${products.title} || ' ' || ${products.description})
					@@ plainto_tsquery('spanish', ${query})
				or ${products.title} ilike ${pattern}
				or ${products.description} ilike ${pattern}
			)`,
		);
	}

	if (filters.categoryId) {
		conditions.push(eq(products.categoryId, filters.categoryId));
	}

	return and(...conditions);
}

export const storefrontRepository: StorefrontRepository = {
	async listCategories(): Promise<CategorySummary[]> {
		return db
			.select({ id: category.id, title: category.title, slug: category.slug })
			.from(category)
			.orderBy(asc(category.title));
	},

	async listProducts(filters = {}) {
		const limit = filters.limit ?? 24;
		const offset = filters.offset ?? 0;
		const where = buildConditions(filters);

		const rows = await db
			.select({
				id: products.id,
				title: products.title,
				slug: products.slug,
				description: products.description,
				priceCents: products.priceCents,
				categoryId: products.categoryId,
				categoryTitle: category.title,
				organizationId: products.organizationId,
				organizationName: sql<string>`(
					select org.name from organization org
					where org.id = ${products.organizationId}
				)`,
				imageUrl: firstImageSql,
				availableStock: availableStockSql,
			})
			.from(products)
			.innerJoin(business, eq(products.organizationId, business.organizationId))
			.leftJoin(category, eq(products.categoryId, category.id))
			.where(and(where, sql`${availableStockSql} > 0`))
			.orderBy(desc(products.createdAt))
			.limit(limit)
			.offset(offset);

		const [countRow] = await db
			.select({ total: sql<number>`count(*)::int` })
			.from(products)
			.innerJoin(business, eq(products.organizationId, business.organizationId))
			.where(and(where, sql`${availableStockSql} > 0`));

		return {
			items: rows.map(
				(row): StorefrontProductSummary => ({
					...row,
					categoryTitle: row.categoryTitle ?? null,
					organizationName: row.organizationName ?? "",
					imageUrl: row.imageUrl ?? null,
				}),
			),
			total: countRow?.total ?? 0,
		};
	},

	async getProduct(productId): Promise<StorefrontProductDetail | null> {
		const [product] = await db
			.select({
				id: products.id,
				title: products.title,
				slug: products.slug,
				description: products.description,
				priceCents: products.priceCents,
				categoryId: products.categoryId,
				categoryTitle: category.title,
				organizationId: products.organizationId,
				organizationName: sql<string>`(
					select org.name from organization org
					where org.id = ${products.organizationId}
				)`,
				imageUrl: firstImageSql,
				availableStock: availableStockSql,
			})
			.from(products)
			.innerJoin(business, eq(products.organizationId, business.organizationId))
			.leftJoin(category, eq(products.categoryId, category.id))
			.where(
				and(
					eq(products.id, productId),
					eq(business.status, "approved"),
					sql`${products.deletedAt} is null`,
				),
			)
			.limit(1);

		if (!product) return null;

		const imageRows = await db
			.select({ url: images.url, position: images.position })
			.from(images)
			.where(eq(images.productId, productId))
			.orderBy(asc(images.position));

		const optionRows = await db
			.select({
				optionId: options.id,
				optionName: options.name,
				position: options.position,
				valueId: optionValues.id,
				value: optionValues.value,
				valueImageUrl: sql<string | null>`(
					select img.url from images img
					where img.option_value_id = "option_values"."id"
					order by img.position asc
					limit 1
				)`,
			})
			.from(options)
			.leftJoin(optionValues, eq(optionValues.optionId, options.id))
			.where(eq(options.productId, productId))
			.orderBy(asc(options.position), asc(optionValues.value));

		const variantRows = await db
			.select({
				id: variants.id,
				sku: variants.sku,
				priceCents: variants.priceCents,
				weightGrams: variants.weightGrams,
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
			.where(eq(variants.productId, productId))
			.orderBy(asc(variants.sku));

		const variantIds = variantRows.map((variant) => variant.id);
		const optionValueRows = variantIds.length
			? await db
					.select({
						variantId: variantOptionValues.variantId,
						optionName: options.name,
						optionPosition: options.position,
						value: optionValues.value,
					})
					.from(variantOptionValues)
					.innerJoin(
						optionValues,
						eq(variantOptionValues.optionValuesId, optionValues.id),
					)
					.innerJoin(options, eq(optionValues.optionId, options.id))
					.where(inArray(variantOptionValues.variantId, variantIds))
					.orderBy(asc(options.position))
			: [];

		const optionValuesByVariant = new Map<
			string,
			Array<{ option: string; value: string }>
		>();
		for (const row of optionValueRows) {
			const list = optionValuesByVariant.get(row.variantId) ?? [];
			list.push({ option: row.optionName, value: row.value });
			optionValuesByVariant.set(row.variantId, list);
		}

		const optionsById = new Map<
			string,
			StorefrontProductDetail["options"][number]
		>();
		for (const row of optionRows) {
			const option = optionsById.get(row.optionId) ?? {
				id: row.optionId,
				name: row.optionName,
				position: row.position,
				values: [],
			};

			if (row.valueId && row.value) {
				option.values.push({
					id: row.valueId,
					value: row.value,
					imageUrl: row.valueImageUrl ?? null,
				});
			}

			optionsById.set(row.optionId, option);
		}

		const storefrontVariants: StorefrontVariant[] = variantRows.map((row) => ({
			...row,
			optionValues: optionValuesByVariant.get(row.id) ?? [],
		}));

		return {
			...product,
			categoryTitle: product.categoryTitle ?? null,
			organizationName: product.organizationName ?? "",
			imageUrl: product.imageUrl ?? null,
			images: imageRows,
			options: [...optionsById.values()],
			variants: storefrontVariants,
		};
	},
};
