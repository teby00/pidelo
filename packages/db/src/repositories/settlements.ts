import type {
	SettlementLineView,
	SettlementPreview,
	SettlementRepository,
	SettlementSummary,
} from "@repo/application";
import { ConflictError, NotFoundError } from "@repo/domain";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../client";
import {
	businessSettlementLines,
	businessSettlements,
	orderItems,
	orders,
	organization,
} from "../schema";

const payableConditions = (organizationId: string) =>
	and(
		eq(orderItems.organizationId, organizationId),
		inArray(orders.status, ["delivered", "completed"]),
		inArray(orders.cashStatus, ["collected", "handed_over"]),
		sql`not exists (
			select 1 from business_settlement_lines bsl
			where bsl.order_item_id = ${orderItems.id}
		)`,
	);

const settlementColumns = {
	id: businessSettlements.id,
	organizationId: businessSettlements.organizationId,
	organizationName: organization.name,
	periodStart: businessSettlements.periodStart,
	periodEnd: businessSettlements.periodEnd,
	grossCents: businessSettlements.grossCents,
	commissionCents: businessSettlements.commissionCents,
	netCents: businessSettlements.netCents,
	status: businessSettlements.status,
	reference: businessSettlements.reference,
	notes: businessSettlements.notes,
	paidAt: businessSettlements.paidAt,
	createdAt: businessSettlements.createdAt,
};

function toSummary(row: SettlementSummary): SettlementSummary {
	return row;
}

async function loadPayableLines(
	organizationId: string,
): Promise<SettlementLineView[]> {
	return db
		.select({
			orderItemId: orderItems.id,
			orderId: orderItems.orderId,
			productTitle: orderItems.productTitle,
			lineGrossCents: orderItems.lineGrossCents,
			commissionCents: orderItems.commissionCents,
			lineNetCents: orderItems.lineNetCents,
			createdAt: orderItems.createdAt,
		})
		.from(orderItems)
		.innerJoin(orders, eq(orderItems.orderId, orders.id))
		.where(payableConditions(organizationId))
		.orderBy(asc(orderItems.createdAt));
}

export const settlementRepository: SettlementRepository = {
	async listPayable(organizationId): Promise<SettlementPreview> {
		const [org] = await db
			.select({ name: organization.name })
			.from(organization)
			.where(eq(organization.id, organizationId))
			.limit(1);

		if (!org) {
			throw new NotFoundError("El negocio no existe.");
		}

		const lines = await loadPayableLines(organizationId);

		return {
			organizationId,
			organizationName: org.name,
			grossCents: lines.reduce((total, line) => total + line.lineGrossCents, 0),
			commissionCents: lines.reduce(
				(total, line) => total + line.commissionCents,
				0,
			),
			netCents: lines.reduce((total, line) => total + line.lineNetCents, 0),
			linesCount: lines.length,
			lines,
		};
	},

	async listForOrganization(organizationId) {
		const rows = await db
			.select(settlementColumns)
			.from(businessSettlements)
			.innerJoin(
				organization,
				eq(businessSettlements.organizationId, organization.id),
			)
			.where(eq(businessSettlements.organizationId, organizationId))
			.orderBy(desc(businessSettlements.createdAt));
		return rows.map(toSummary);
	},

	async listForPlatform() {
		const rows = await db
			.select(settlementColumns)
			.from(businessSettlements)
			.innerJoin(
				organization,
				eq(businessSettlements.organizationId, organization.id),
			)
			.orderBy(desc(businessSettlements.createdAt));
		return rows.map(toSummary);
	},

	async create(input) {
		return db.transaction(async (tx) => {
			const lines = await tx
				.select({
					id: orderItems.id,
					grossCents: orderItems.lineGrossCents,
					commissionCents: orderItems.commissionCents,
					netCents: orderItems.lineNetCents,
					createdAt: orderItems.createdAt,
				})
				.from(orderItems)
				.innerJoin(orders, eq(orderItems.orderId, orders.id))
				.where(payableConditions(input.organizationId))
				.orderBy(asc(orderItems.createdAt));

			if (lines.length === 0) {
				throw new ConflictError(
					"No hay ventas pendientes de liquidar para este negocio.",
				);
			}

			const grossCents = lines.reduce(
				(total, line) => total + line.grossCents,
				0,
			);
			const commissionCents = lines.reduce(
				(total, line) => total + line.commissionCents,
				0,
			);
			const netCents = lines.reduce((total, line) => total + line.netCents, 0);

			const [created] = await tx
				.insert(businessSettlements)
				.values({
					organizationId: input.organizationId,
					periodStart: input.periodStart,
					periodEnd: input.periodEnd,
					grossCents,
					commissionCents,
					netCents,
					createdByUserId: input.createdByUserId,
					notes: input.notes,
				})
				.returning({ id: businessSettlements.id });

			if (!created) {
				throw new Error("No se pudo crear la liquidación.");
			}

			await tx.insert(businessSettlementLines).values(
				lines.map((line) => ({
					settlementId: created.id,
					orderItemId: line.id,
					grossCents: line.grossCents,
					commissionCents: line.commissionCents,
					netCents: line.netCents,
				})),
			);

			return { id: created.id };
		});
	},

	async markPaid(input) {
		const [settlement] = await db
			.select({
				id: businessSettlements.id,
				status: businessSettlements.status,
			})
			.from(businessSettlements)
			.where(eq(businessSettlements.id, input.settlementId))
			.limit(1);

		if (!settlement) {
			throw new NotFoundError("La liquidación no existe.");
		}

		if (settlement.status !== "pending") {
			throw new ConflictError("La liquidación ya fue procesada.");
		}

		await db
			.update(businessSettlements)
			.set({ status: "paid", paidAt: new Date() })
			.where(eq(businessSettlements.id, input.settlementId));
	},
};
