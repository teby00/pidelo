import type {
	IntakeRequestDetail,
	IntakeRequestRepository,
	IntakeRequestSummary,
} from "@repo/application";
import { ConflictError, NotFoundError, ValidationError } from "@repo/domain";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../client";
import {
	intakeRequestItems,
	intakeRequests,
	organization,
	products,
	variants,
} from "../schema";
import { addStock, getCentralWarehouseId } from "./inventory-store";

function toSummary(row: {
	id: string;
	organizationId: string;
	status: IntakeRequestSummary["status"];
	notes: string | null;
	createdAt: Date;
	reviewedAt: Date | null;
	rejectionReason: string | null;
	organizationName?: string | null;
	linesCount: number;
	totalRequested: number;
	totalAccepted: number;
}): IntakeRequestSummary {
	return row;
}

async function loadDetail(
	request: typeof intakeRequests.$inferSelect,
	organizationName: string | null = null,
): Promise<IntakeRequestDetail> {
	const lines = await db
		.select({
			id: intakeRequestItems.id,
			variantId: intakeRequestItems.variantId,
			productTitle: products.title,
			variantSku: variants.sku,
			requestedQuantity: intakeRequestItems.requestedQuantity,
			receivedQuantity: intakeRequestItems.receivedQuantity,
			acceptedQuantity: intakeRequestItems.acceptedQuantity,
			rejectionReason: intakeRequestItems.rejectionReason,
		})
		.from(intakeRequestItems)
		.innerJoin(variants, eq(intakeRequestItems.variantId, variants.id))
		.innerJoin(products, eq(variants.productId, products.id))
		.where(eq(intakeRequestItems.requestId, request.id))
		.orderBy(asc(products.title));

	return {
		...request,
		organizationName,
		linesCount: lines.length,
		totalRequested: lines.reduce(
			(total, line) => total + line.requestedQuantity,
			0,
		),
		totalAccepted: lines.reduce(
			(total, line) => total + line.acceptedQuantity,
			0,
		),
		lines,
	};
}

export const intakeRequestRepository: IntakeRequestRepository = {
	async create(input) {
		const variantIds = input.lines.map((line) => line.variantId);

		const variantRows = await db
			.select({
				variantId: variants.id,
				deletedAt: products.deletedAt,
			})
			.from(variants)
			.innerJoin(products, eq(variants.productId, products.id))
			.where(
				and(
					inArray(variants.id, variantIds),
					eq(products.organizationId, input.organizationId),
				),
			);

		if (variantRows.length !== variantIds.length) {
			throw new ValidationError(
				"Una o más variantes no pertenecen a tu negocio.",
			);
		}

		if (variantRows.some((row) => row.deletedAt !== null)) {
			throw new ValidationError(
				"No puedes solicitar el ingreso de productos eliminados.",
			);
		}

		return db.transaction(async (tx) => {
			const [request] = await tx
				.insert(intakeRequests)
				.values({
					organizationId: input.organizationId,
					notes: input.notes,
					submittedByUserId: input.submittedByUserId,
				})
				.returning({ id: intakeRequests.id });

			if (!request) {
				throw new Error("No se pudo crear la solicitud de ingreso.");
			}

			await tx.insert(intakeRequestItems).values(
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
				id: intakeRequests.id,
				organizationId: intakeRequests.organizationId,
				status: intakeRequests.status,
				notes: intakeRequests.notes,
				createdAt: intakeRequests.createdAt,
				reviewedAt: intakeRequests.reviewedAt,
				rejectionReason: intakeRequests.rejectionReason,
				linesCount: sql<number>`count(${intakeRequestItems.id})::int`,
				totalRequested: sql<number>`coalesce(sum(${intakeRequestItems.requestedQuantity}), 0)::int`,
				totalAccepted: sql<number>`coalesce(sum(${intakeRequestItems.acceptedQuantity}), 0)::int`,
			})
			.from(intakeRequests)
			.leftJoin(
				intakeRequestItems,
				eq(intakeRequestItems.requestId, intakeRequests.id),
			)
			.where(eq(intakeRequests.organizationId, organizationId))
			.groupBy(intakeRequests.id)
			.orderBy(desc(intakeRequests.createdAt));

		return rows.map(toSummary);
	},

	async getById(input): Promise<IntakeRequestDetail | null> {
		const [request] = await db
			.select()
			.from(intakeRequests)
			.where(
				and(
					eq(intakeRequests.id, input.requestId),
					eq(intakeRequests.organizationId, input.organizationId),
				),
			)
			.limit(1);

		if (!request) return null;

		return loadDetail(request);
	},

	async getDetailForPlatform(requestId) {
		const [request] = await db
			.select({
				request: intakeRequests,
				organizationName: organization.name,
			})
			.from(intakeRequests)
			.innerJoin(
				organization,
				eq(intakeRequests.organizationId, organization.id),
			)
			.where(eq(intakeRequests.id, requestId))
			.limit(1);

		if (!request) return null;

		return loadDetail(request.request, request.organizationName);
	},

	async getForReview(requestId) {
		const [request] = await db
			.select({
				organizationId: intakeRequests.organizationId,
				status: intakeRequests.status,
			})
			.from(intakeRequests)
			.where(eq(intakeRequests.id, requestId))
			.limit(1);

		if (!request) return null;

		const lines = await db
			.select({
				id: intakeRequestItems.id,
				requestedQuantity: intakeRequestItems.requestedQuantity,
			})
			.from(intakeRequestItems)
			.where(eq(intakeRequestItems.requestId, requestId));

		return { ...request, lines };
	},

	async review(input) {
		await db.transaction(async (tx) => {
			const [request] = await tx
				.select()
				.from(intakeRequests)
				.where(eq(intakeRequests.id, input.requestId))
				.for("update")
				.limit(1);

			if (!request) {
				throw new NotFoundError("Solicitud de ingreso no encontrada.");
			}

			if (request.status !== "pending") {
				throw new ConflictError("La solicitud ya fue revisada.");
			}

			const items = await tx
				.select()
				.from(intakeRequestItems)
				.where(eq(intakeRequestItems.requestId, request.id));

			const itemById = new Map(items.map((item) => [item.id, item]));

			if (input.decisions.length !== items.length) {
				throw new ValidationError(
					"Debes registrar una decisión por cada línea de la solicitud.",
				);
			}

			const warehouseId = await getCentralWarehouseId(tx);

			for (const decision of input.decisions) {
				const item = itemById.get(decision.lineId);

				if (!item) {
					throw new ValidationError(
						"Una de las líneas no pertenece a la solicitud.",
					);
				}

				await tx
					.update(intakeRequestItems)
					.set({
						receivedQuantity: decision.receivedQuantity,
						acceptedQuantity: decision.acceptedQuantity,
						rejectionReason: decision.rejectionReason,
					})
					.where(eq(intakeRequestItems.id, item.id));

				if (decision.acceptedQuantity > 0) {
					await addStock(
						tx,
						{
							warehouseId,
							organizationId: request.organizationId,
							variantId: item.variantId,
							createdByUserId: input.reviewerUserId,
							reason: "Recepción aprobada en el almacén central",
							intakeRequestId: request.id,
						},
						decision.acceptedQuantity,
					);
				}
			}

			await tx
				.update(intakeRequests)
				.set({
					status: input.status,
					reviewedAt: new Date(),
					reviewedByUserId: input.reviewerUserId,
					rejectionReason: input.rejectionReason,
				})
				.where(eq(intakeRequests.id, request.id));
		});
	},

	async listPendingForPlatform() {
		const rows = await db
			.select({
				id: intakeRequests.id,
				organizationId: intakeRequests.organizationId,
				organizationName: organization.name,
				status: intakeRequests.status,
				notes: intakeRequests.notes,
				createdAt: intakeRequests.createdAt,
				reviewedAt: intakeRequests.reviewedAt,
				rejectionReason: intakeRequests.rejectionReason,
				linesCount: sql<number>`count(${intakeRequestItems.id})::int`,
				totalRequested: sql<number>`coalesce(sum(${intakeRequestItems.requestedQuantity}), 0)::int`,
				totalAccepted: sql<number>`coalesce(sum(${intakeRequestItems.acceptedQuantity}), 0)::int`,
			})
			.from(intakeRequests)
			.innerJoin(
				organization,
				eq(intakeRequests.organizationId, organization.id),
			)
			.leftJoin(
				intakeRequestItems,
				eq(intakeRequestItems.requestId, intakeRequests.id),
			)
			.where(eq(intakeRequests.status, "pending"))
			.groupBy(intakeRequests.id, organization.name)
			.orderBy(asc(intakeRequests.createdAt));

		return rows.map(toSummary);
	},
};
