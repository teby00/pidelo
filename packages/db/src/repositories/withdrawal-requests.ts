import type {
	WithdrawalRequestDetail,
	WithdrawalRequestRepository,
	WithdrawalRequestSummary,
} from "@repo/application";
import { ConflictError, NotFoundError, ValidationError } from "@repo/domain";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../client";
import {
	inventoryItems,
	organization,
	products,
	variants,
	withdrawalRequestItems,
	withdrawalRequests,
} from "../schema";
import {
	getCentralWarehouseId,
	releaseStock,
	removeStock,
	reserveStock,
} from "./inventory-store";

async function loadDetail(
	request: typeof withdrawalRequests.$inferSelect,
	organizationName: string | null = null,
): Promise<WithdrawalRequestDetail> {
	const lines = await db
		.select({
			id: withdrawalRequestItems.id,
			variantId: withdrawalRequestItems.variantId,
			productTitle: products.title,
			variantSku: variants.sku,
			requestedQuantity: withdrawalRequestItems.requestedQuantity,
			preparedQuantity: withdrawalRequestItems.preparedQuantity,
			withdrawnQuantity: withdrawalRequestItems.withdrawnQuantity,
		})
		.from(withdrawalRequestItems)
		.innerJoin(variants, eq(withdrawalRequestItems.variantId, variants.id))
		.innerJoin(products, eq(variants.productId, products.id))
		.where(eq(withdrawalRequestItems.requestId, request.id))
		.orderBy(asc(products.title));

	return {
		...request,
		organizationName,
		linesCount: lines.length,
		totalRequested: lines.reduce(
			(total, line) => total + line.requestedQuantity,
			0,
		),
		totalWithdrawn: lines.reduce(
			(total, line) => total + line.withdrawnQuantity,
			0,
		),
		lines,
	};
}

export const withdrawalRequestRepository: WithdrawalRequestRepository = {
	async create(input) {
		const variantIds = input.lines.map((line) => line.variantId);

		const rows = await db
			.select({
				variantId: variants.id,
				quantityOnHand: inventoryItems.quantityOnHand,
				quantityReserved: inventoryItems.quantityReserved,
			})
			.from(variants)
			.innerJoin(products, eq(variants.productId, products.id))
			.leftJoin(
				inventoryItems,
				and(
					eq(inventoryItems.variantId, variants.id),
					eq(inventoryItems.organizationId, input.organizationId),
				),
			)
			.where(
				and(
					inArray(variants.id, variantIds),
					eq(products.organizationId, input.organizationId),
				),
			);

		if (rows.length !== variantIds.length) {
			throw new ValidationError(
				"Una o más variantes no pertenecen a tu negocio.",
			);
		}

		const stockByVariant = new Map(
			rows.map((row) => [
				row.variantId,
				{
					onHand: row.quantityOnHand ?? 0,
					reserved: row.quantityReserved ?? 0,
				},
			]),
		);

		for (const line of input.lines) {
			const stock = stockByVariant.get(line.variantId);
			const available = Math.max(
				0,
				(stock?.onHand ?? 0) - (stock?.reserved ?? 0),
			);

			if (line.quantity > available) {
				throw new ValidationError(
					"No puedes retirar más existencias de las que tienes disponibles en el almacén.",
				);
			}
		}

		return db.transaction(async (tx) => {
			const [request] = await tx
				.insert(withdrawalRequests)
				.values({
					organizationId: input.organizationId,
					notes: input.notes,
					submittedByUserId: input.submittedByUserId,
				})
				.returning({ id: withdrawalRequests.id });

			if (!request) {
				throw new Error("No se pudo crear la solicitud de retiro.");
			}

			await tx.insert(withdrawalRequestItems).values(
				input.lines.map((line) => ({
					requestId: request.id,
					variantId: line.variantId,
					requestedQuantity: line.quantity,
				})),
			);

			return { id: request.id };
		});
	},

	async listByOrganization(organizationId) {
		const rows = await db
			.select({
				id: withdrawalRequests.id,
				organizationId: withdrawalRequests.organizationId,
				status: withdrawalRequests.status,
				notes: withdrawalRequests.notes,
				createdAt: withdrawalRequests.createdAt,
				preparedAt: withdrawalRequests.preparedAt,
				completedAt: withdrawalRequests.completedAt,
				receivedBy: withdrawalRequests.receivedBy,
				rejectionReason: withdrawalRequests.rejectionReason,
				linesCount: sql<number>`count(${withdrawalRequestItems.id})::int`,
				totalRequested: sql<number>`coalesce(sum(${withdrawalRequestItems.requestedQuantity}), 0)::int`,
				totalWithdrawn: sql<number>`coalesce(sum(${withdrawalRequestItems.withdrawnQuantity}), 0)::int`,
			})
			.from(withdrawalRequests)
			.leftJoin(
				withdrawalRequestItems,
				eq(withdrawalRequestItems.requestId, withdrawalRequests.id),
			)
			.where(eq(withdrawalRequests.organizationId, organizationId))
			.groupBy(withdrawalRequests.id)
			.orderBy(desc(withdrawalRequests.createdAt));

		return rows.map(
			(row): WithdrawalRequestSummary => ({
				id: row.id,
				organizationId: row.organizationId,
				status: row.status,
				notes: row.notes,
				createdAt: row.createdAt,
				preparedAt: row.preparedAt,
				completedAt: row.completedAt,
				receivedBy: row.receivedBy,
				rejectionReason: row.rejectionReason,
				linesCount: row.linesCount,
				totalRequested: row.totalRequested,
				totalWithdrawn: row.totalWithdrawn,
			}),
		);
	},

	async getById(input): Promise<WithdrawalRequestDetail | null> {
		const [request] = await db
			.select()
			.from(withdrawalRequests)
			.where(
				and(
					eq(withdrawalRequests.id, input.requestId),
					eq(withdrawalRequests.organizationId, input.organizationId),
				),
			)
			.limit(1);

		if (!request) return null;

		return loadDetail(request);
	},

	async getDetailForPlatform(requestId) {
		const [request] = await db
			.select({
				request: withdrawalRequests,
				organizationName: organization.name,
			})
			.from(withdrawalRequests)
			.innerJoin(
				organization,
				eq(withdrawalRequests.organizationId, organization.id),
			)
			.where(eq(withdrawalRequests.id, requestId))
			.limit(1);

		if (!request) return null;

		return loadDetail(request.request, request.organizationName);
	},

	async getForReview(requestId) {
		const [request] = await db
			.select({
				organizationId: withdrawalRequests.organizationId,
				status: withdrawalRequests.status,
			})
			.from(withdrawalRequests)
			.where(eq(withdrawalRequests.id, requestId))
			.limit(1);

		if (!request) return null;

		const lines = await db
			.select({
				id: withdrawalRequestItems.id,
				requestedQuantity: withdrawalRequestItems.requestedQuantity,
				preparedQuantity: withdrawalRequestItems.preparedQuantity,
			})
			.from(withdrawalRequestItems)
			.where(eq(withdrawalRequestItems.requestId, requestId));

		return { ...request, lines };
	},

	async prepare(input) {
		await db.transaction(async (tx) => {
			const [request] = await tx
				.select()
				.from(withdrawalRequests)
				.where(eq(withdrawalRequests.id, input.requestId))
				.for("update")
				.limit(1);

			if (!request) {
				throw new NotFoundError("Solicitud de retiro no encontrada.");
			}

			if (request.status !== "pending") {
				throw new ConflictError("La solicitud ya fue revisada.");
			}

			const items = await tx
				.select()
				.from(withdrawalRequestItems)
				.where(eq(withdrawalRequestItems.requestId, request.id));

			const itemById = new Map(items.map((item) => [item.id, item]));
			const warehouseId = await getCentralWarehouseId(tx);

			for (const decision of input.decisions) {
				const item = itemById.get(decision.lineId);

				if (!item) {
					throw new ValidationError(
						"Una de las líneas no pertenece a la solicitud.",
					);
				}

				if (decision.preparedQuantity > item.requestedQuantity) {
					throw new ValidationError(
						"La cantidad preparada no puede superar la solicitada.",
					);
				}

				await tx
					.update(withdrawalRequestItems)
					.set({ preparedQuantity: decision.preparedQuantity })
					.where(eq(withdrawalRequestItems.id, item.id));

				await reserveStock(
					tx,
					{
						warehouseId,
						organizationId: request.organizationId,
						variantId: item.variantId,
						createdByUserId: input.reviewerUserId,
						reason: "Preparación de retiro solicitado por el negocio",
						withdrawalRequestId: request.id,
					},
					decision.preparedQuantity,
				);
			}

			await tx
				.update(withdrawalRequests)
				.set({
					status: "prepared",
					preparedAt: new Date(),
					preparedByUserId: input.reviewerUserId,
				})
				.where(eq(withdrawalRequests.id, request.id));
		});
	},

	async complete(input) {
		await db.transaction(async (tx) => {
			const [request] = await tx
				.select()
				.from(withdrawalRequests)
				.where(eq(withdrawalRequests.id, input.requestId))
				.for("update")
				.limit(1);

			if (!request) {
				throw new NotFoundError("Solicitud de retiro no encontrada.");
			}

			if (request.status !== "prepared") {
				throw new ConflictError("La solicitud no está preparada.");
			}

			const items = await tx
				.select()
				.from(withdrawalRequestItems)
				.where(eq(withdrawalRequestItems.requestId, request.id));

			const itemById = new Map(items.map((item) => [item.id, item]));
			const warehouseId = await getCentralWarehouseId(tx);

			for (const decision of input.decisions) {
				const item = itemById.get(decision.lineId);

				if (!item) {
					throw new ValidationError(
						"Una de las líneas no pertenece a la solicitud.",
					);
				}

				if (decision.withdrawnQuantity > item.preparedQuantity) {
					throw new ValidationError(
						"La cantidad entregada no puede superar la preparada.",
					);
				}

				await releaseStock(
					tx,
					{
						warehouseId,
						organizationId: request.organizationId,
						variantId: item.variantId,
						createdByUserId: input.reviewerUserId,
						reason: "Cierre de retiro en el almacén central",
						withdrawalRequestId: request.id,
					},
					item.preparedQuantity,
				);

				if (decision.withdrawnQuantity > 0) {
					await removeStock(
						tx,
						{
							warehouseId,
							organizationId: request.organizationId,
							variantId: item.variantId,
							createdByUserId: input.reviewerUserId,
							reason: "Entrega física de mercancía al negocio",
							withdrawalRequestId: request.id,
						},
						decision.withdrawnQuantity,
					);
				}

				await tx
					.update(withdrawalRequestItems)
					.set({ withdrawnQuantity: decision.withdrawnQuantity })
					.where(eq(withdrawalRequestItems.id, item.id));
			}

			await tx
				.update(withdrawalRequests)
				.set({
					status: "completed",
					receivedBy: input.receivedBy,
					completedAt: new Date(),
					completedByUserId: input.reviewerUserId,
				})
				.where(eq(withdrawalRequests.id, request.id));
		});
	},

	async listPendingForPlatform() {
		const rows = await db
			.select({
				id: withdrawalRequests.id,
				organizationId: withdrawalRequests.organizationId,
				organizationName: organization.name,
				status: withdrawalRequests.status,
				notes: withdrawalRequests.notes,
				createdAt: withdrawalRequests.createdAt,
				preparedAt: withdrawalRequests.preparedAt,
				completedAt: withdrawalRequests.completedAt,
				receivedBy: withdrawalRequests.receivedBy,
				rejectionReason: withdrawalRequests.rejectionReason,
				linesCount: sql<number>`count(${withdrawalRequestItems.id})::int`,
				totalRequested: sql<number>`coalesce(sum(${withdrawalRequestItems.requestedQuantity}), 0)::int`,
				totalWithdrawn: sql<number>`coalesce(sum(${withdrawalRequestItems.withdrawnQuantity}), 0)::int`,
			})
			.from(withdrawalRequests)
			.innerJoin(
				organization,
				eq(withdrawalRequests.organizationId, organization.id),
			)
			.leftJoin(
				withdrawalRequestItems,
				eq(withdrawalRequestItems.requestId, withdrawalRequests.id),
			)
			.where(inArray(withdrawalRequests.status, ["pending", "prepared"]))
			.groupBy(withdrawalRequests.id, organization.name)
			.orderBy(asc(withdrawalRequests.createdAt));

		return rows.map(
			(row): WithdrawalRequestSummary => ({
				id: row.id,
				organizationId: row.organizationId,
				organizationName: row.organizationName,
				status: row.status,
				notes: row.notes,
				createdAt: row.createdAt,
				preparedAt: row.preparedAt,
				completedAt: row.completedAt,
				receivedBy: row.receivedBy,
				rejectionReason: row.rejectionReason,
				linesCount: row.linesCount,
				totalRequested: row.totalRequested,
				totalWithdrawn: row.totalWithdrawn,
			}),
		);
	},
};
