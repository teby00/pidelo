import type { InventoryRepository, InventoryRow } from "@repo/application";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "../client";
import { inventoryItems, products, variants, warehouse } from "../schema";

export const inventoryRepository: InventoryRepository = {
	async listByOrganization(organizationId): Promise<InventoryRow[]> {
		const rows = await db
			.select({
				variantId: variants.id,
				productId: products.id,
				productTitle: products.title,
				variantSku: variants.sku,
				weightGrams: variants.weightGrams,
				quantityOnHand: inventoryItems.quantityOnHand,
				quantityReserved: inventoryItems.quantityReserved,
				warehouseName: warehouse.name,
			})
			.from(inventoryItems)
			.innerJoin(variants, eq(inventoryItems.variantId, variants.id))
			.innerJoin(products, eq(variants.productId, products.id))
			.innerJoin(warehouse, eq(inventoryItems.warehouseId, warehouse.id))
			.where(eq(inventoryItems.organizationId, organizationId))
			.orderBy(asc(products.title), asc(variants.sku));

		return rows.map((row) => ({
			...row,
			available: Math.max(0, row.quantityOnHand - row.quantityReserved),
		}));
	},

	async availableForVariant(organizationId, variantId) {
		const [row] = await db
			.select({
				available: sql<number>`coalesce(sum(greatest(${inventoryItems.quantityOnHand} - ${inventoryItems.quantityReserved}, 0)), 0)::int`,
			})
			.from(inventoryItems)
			.where(
				and(
					eq(inventoryItems.organizationId, organizationId),
					eq(inventoryItems.variantId, variantId),
				),
			);

		return row?.available ?? 0;
	},
};
