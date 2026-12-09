import { ConflictError } from "@repo/domain";
import { and, eq, sql } from "drizzle-orm";
import type { DrizzleTransaction } from "../client";
import { inventoryItems, inventoryMovements, warehouse } from "../schema";

export const CENTRAL_WAREHOUSE_NAME = "Almacén central Pídelo";

/** Devuelve (o crea) el almacén central activo de Pídelo. */
export async function getCentralWarehouseId(
	tx: DrizzleTransaction,
): Promise<string> {
	const [existing] = await tx
		.select({ id: warehouse.id })
		.from(warehouse)
		.where(eq(warehouse.active, true))
		.orderBy(warehouse.createdAt)
		.limit(1);

	if (existing) return existing.id;

	const [created] = await tx
		.insert(warehouse)
		.values({ name: CENTRAL_WAREHOUSE_NAME })
		.onConflictDoNothing({ target: warehouse.name })
		.returning({ id: warehouse.id });

	if (created) return created.id;

	const [byName] = await tx
		.select({ id: warehouse.id })
		.from(warehouse)
		.where(eq(warehouse.name, CENTRAL_WAREHOUSE_NAME))
		.limit(1);

	if (!byName) {
		throw new Error("No se pudo inicializar el almacén central.");
	}

	return byName.id;
}

type MovementContext = {
	warehouseId: string;
	organizationId: string;
	variantId: string;
	createdByUserId: string;
	reason: string;
	intakeRequestId?: string | null;
	withdrawalRequestId?: string | null;
};

/** Suma stock vendible y registra el movimiento de entrada. */
export async function addStock(
	tx: DrizzleTransaction,
	context: MovementContext,
	quantity: number,
): Promise<void> {
	if (!Number.isInteger(quantity) || quantity <= 0) {
		throw new ConflictError("La cantidad a ingresar debe ser mayor que cero.");
	}

	const [item] = await tx
		.insert(inventoryItems)
		.values({
			warehouseId: context.warehouseId,
			organizationId: context.organizationId,
			variantId: context.variantId,
			quantityOnHand: quantity,
		})
		.onConflictDoUpdate({
			target: [
				inventoryItems.warehouseId,
				inventoryItems.organizationId,
				inventoryItems.variantId,
			],
			set: {
				quantityOnHand: sql`${inventoryItems.quantityOnHand} + ${quantity}`,
			},
		})
		.returning({ id: inventoryItems.id });

	if (!item) {
		throw new Error("No se pudo actualizar el inventario.");
	}

	await tx.insert(inventoryMovements).values({
		inventoryItemId: item.id,
		warehouseId: context.warehouseId,
		organizationId: context.organizationId,
		variantId: context.variantId,
		type: "intake_accepted",
		quantity,
		reason: context.reason,
		intakeRequestId: context.intakeRequestId ?? null,
		withdrawalRequestId: context.withdrawalRequestId ?? null,
		createdByUserId: context.createdByUserId,
	});
}

/** Resta stock físico y registra el movimiento de salida. */
export async function removeStock(
	tx: DrizzleTransaction,
	context: MovementContext,
	quantity: number,
): Promise<void> {
	if (!Number.isInteger(quantity) || quantity <= 0) {
		throw new ConflictError("La cantidad a retirar debe ser mayor que cero.");
	}

	const [item] = await tx
		.select({ id: inventoryItems.id, onHand: inventoryItems.quantityOnHand })
		.from(inventoryItems)
		.where(
			and(
				eq(inventoryItems.warehouseId, context.warehouseId),
				eq(inventoryItems.organizationId, context.organizationId),
				eq(inventoryItems.variantId, context.variantId),
			),
		)
		.limit(1);

	if (!item || item.onHand < quantity) {
		throw new ConflictError(
			"No hay existencias suficientes para completar la operación.",
		);
	}

	await tx
		.update(inventoryItems)
		.set({
			quantityOnHand: sql`${inventoryItems.quantityOnHand} - ${quantity}`,
		})
		.where(eq(inventoryItems.id, item.id));

	await tx.insert(inventoryMovements).values({
		inventoryItemId: item.id,
		warehouseId: context.warehouseId,
		organizationId: context.organizationId,
		variantId: context.variantId,
		type: "withdrawal",
		quantity,
		reason: context.reason,
		intakeRequestId: context.intakeRequestId ?? null,
		withdrawalRequestId: context.withdrawalRequestId ?? null,
		createdByUserId: context.createdByUserId,
	});
}

/** Reserva existencias (por ejemplo al preparar un retiro o una orden). */
export async function reserveStock(
	tx: DrizzleTransaction,
	context: MovementContext,
	quantity: number,
): Promise<void> {
	if (quantity <= 0) return;

	const [item] = await tx
		.select({
			id: inventoryItems.id,
			onHand: inventoryItems.quantityOnHand,
			reserved: inventoryItems.quantityReserved,
		})
		.from(inventoryItems)
		.where(
			and(
				eq(inventoryItems.warehouseId, context.warehouseId),
				eq(inventoryItems.organizationId, context.organizationId),
				eq(inventoryItems.variantId, context.variantId),
			),
		)
		.limit(1);

	if (!item || item.onHand - item.reserved < quantity) {
		throw new ConflictError(
			"No hay existencias disponibles suficientes para reservar.",
		);
	}

	await tx
		.update(inventoryItems)
		.set({
			quantityReserved: sql`${inventoryItems.quantityReserved} + ${quantity}`,
		})
		.where(eq(inventoryItems.id, item.id));

	await tx.insert(inventoryMovements).values({
		inventoryItemId: item.id,
		warehouseId: context.warehouseId,
		organizationId: context.organizationId,
		variantId: context.variantId,
		type: "reservation",
		quantity,
		reason: context.reason,
		withdrawalRequestId: context.withdrawalRequestId ?? null,
		createdByUserId: context.createdByUserId,
	});
}

/** Libera una reserva previa. */
export async function releaseStock(
	tx: DrizzleTransaction,
	context: MovementContext,
	quantity: number,
): Promise<void> {
	if (quantity <= 0) return;

	const [item] = await tx
		.select({ id: inventoryItems.id })
		.from(inventoryItems)
		.where(
			and(
				eq(inventoryItems.warehouseId, context.warehouseId),
				eq(inventoryItems.organizationId, context.organizationId),
				eq(inventoryItems.variantId, context.variantId),
			),
		)
		.limit(1);

	if (!item) return;

	await tx
		.update(inventoryItems)
		.set({
			quantityReserved: sql`greatest(${inventoryItems.quantityReserved} - ${quantity}, 0)`,
		})
		.where(eq(inventoryItems.id, item.id));

	await tx.insert(inventoryMovements).values({
		inventoryItemId: item.id,
		warehouseId: context.warehouseId,
		organizationId: context.organizationId,
		variantId: context.variantId,
		type: "reservation_release",
		quantity,
		reason: context.reason,
		withdrawalRequestId: context.withdrawalRequestId ?? null,
		createdByUserId: context.createdByUserId,
	});
}
