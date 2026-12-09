import { ConflictError, NotFoundError, ValidationError } from "@repo/domain";
import type { ZodError } from "zod";
import { type Actor, assertOrganizationPermission, assertPlatformRole } from "../actor";
import type { Repositories, SettlementPreview, SettlementSummary } from "../ports";
import { createSettlementSchema } from "../schemas";

function parseOrThrow<T>(parse: () => T): T {
	try {
		return parse();
	} catch (error) {
		const zodError = error as ZodError;
		const first = zodError.issues?.[0];
		throw new ValidationError(first?.message ?? "Los datos enviados no son válidos.");
	}
}

export async function getPayableSettlement(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
): Promise<SettlementPreview> {
	assertOrganizationPermission(actor, organizationId, "sales:read");
	return repositories.settlements.listPayable(organizationId);
}

export async function listOrganizationSettlements(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
): Promise<SettlementSummary[]> {
	assertOrganizationPermission(actor, organizationId, "sales:read");
	return repositories.settlements.listForOrganization(organizationId);
}

export async function listPlatformSettlements(repositories: Repositories, actor: Actor): Promise<SettlementSummary[]> {
	assertPlatformRole(actor);
	return repositories.settlements.listForPlatform();
}

export async function createSettlement(
	repositories: Repositories,
	actor: Actor,
	rawInput: unknown,
): Promise<{ id: string }> {
	assertPlatformRole(actor);
	const input = parseOrThrow(() => createSettlementSchema.parse(rawInput));

	const preview = await repositories.settlements.listPayable(input.organizationId);

	if (preview.linesCount === 0) {
		throw new ConflictError("No hay ventas pendientes de liquidar para este negocio.");
	}

	const periodEnd = new Date();
	const periodStart = preview.lines.reduce(
		(earliest, line) => (line.createdAt < earliest ? line.createdAt : earliest),
		preview.lines[0]?.createdAt ?? new Date(),
	);

	return repositories.settlements.create({
		organizationId: input.organizationId,
		periodStart,
		periodEnd,
		createdByUserId: actor.userId,
		notes: input.notes,
	});
}

export async function markSettlementPaid(
	repositories: Repositories,
	actor: Actor,
	settlementId: string,
): Promise<void> {
	assertPlatformRole(actor);

	const all = await repositories.settlements.listForPlatform();
	const settlement = all.find((item) => item.id === settlementId);

	if (!settlement) {
		throw new NotFoundError("La liquidación no existe.");
	}

	if (settlement.status !== "pending") {
		throw new ConflictError("La liquidación ya fue procesada.");
	}

	await repositories.settlements.markPaid({
		settlementId,
		actorUserId: actor.userId,
	});
}
