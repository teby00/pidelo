import {
	ConflictError,
	NotFoundError,
	resolveIntakeRequestStatus,
	ValidationError,
	validateIntakeLineDecision,
	validateWithdrawalLineDecision,
} from "@repo/domain";
import type { ZodError } from "zod";
import { type Actor, assertOrganizationPermission, assertPlatformRole } from "../actor";
import type {
	IntakeRequestDetail,
	IntakeRequestSummary,
	InventoryRow,
	Repositories,
	WithdrawalRequestDetail,
	WithdrawalRequestSummary,
} from "../ports";
import {
	completeWithdrawalSchema,
	createIntakeRequestSchema,
	createWithdrawalRequestSchema,
	prepareWithdrawalSchema,
	reviewIntakeRequestSchema,
} from "../schemas";

function parseOrThrow<T>(parse: () => T): T {
	try {
		return parse();
	} catch (error) {
		const zodError = error as ZodError;
		const first = zodError.issues?.[0];
		throw new ValidationError(first?.message ?? "Los datos enviados no son válidos.");
	}
}

function assertUniqueVariants(lines: ReadonlyArray<{ variantId: string }>): void {
	const seen = new Set<string>();
	for (const line of lines) {
		if (seen.has(line.variantId)) {
			throw new ValidationError("No puedes repetir la misma variante en una solicitud.");
		}
		seen.add(line.variantId);
	}
}

export async function listInventory(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
): Promise<InventoryRow[]> {
	assertOrganizationPermission(actor, organizationId, "inventory:read");
	return repositories.inventory.listByOrganization(organizationId);
}

export async function listIntakeRequests(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
): Promise<IntakeRequestSummary[]> {
	assertOrganizationPermission(actor, organizationId, "inventory:request_intake");
	return repositories.intakeRequests.listByOrganization(organizationId);
}

export async function getIntakeRequest(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	requestId: string,
): Promise<IntakeRequestDetail> {
	assertOrganizationPermission(actor, organizationId, "inventory:request_intake");
	const request = await repositories.intakeRequests.getById({
		organizationId,
		requestId,
	});

	if (!request) {
		throw new NotFoundError("Solicitud de ingreso no encontrada.");
	}

	return request;
}

export async function createIntakeRequest(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	rawInput: unknown,
): Promise<{ id: string }> {
	assertOrganizationPermission(actor, organizationId, "inventory:request_intake");
	const input = parseOrThrow(() => createIntakeRequestSchema.parse(rawInput));
	assertUniqueVariants(input.lines);

	return repositories.intakeRequests.create({
		organizationId,
		submittedByUserId: actor.userId,
		notes: input.notes,
		lines: input.lines,
	});
}

export async function reviewIntakeRequest(
	repositories: Repositories,
	actor: Actor,
	requestId: string,
	rawInput: unknown,
): Promise<void> {
	assertPlatformRole(actor);
	const input = parseOrThrow(() => reviewIntakeRequestSchema.parse(rawInput));

	const request = await repositories.intakeRequests.getForReview(requestId);

	if (!request) {
		throw new NotFoundError("Solicitud de ingreso no encontrada.");
	}

	const requestedByLine = new Map(request.lines.map((line) => [line.id, line.requestedQuantity]));

	if (input.decisions.length !== request.lines.length) {
		throw new ValidationError("Debes registrar una decisión por cada línea de la solicitud.");
	}

	const lines = input.decisions.map((decision) => {
		const requestedQuantity = requestedByLine.get(decision.lineId);
		if (requestedQuantity === undefined) {
			throw new ValidationError("Una de las líneas no pertenece a la solicitud.");
		}
		const line = {
			requestedQuantity,
			receivedQuantity: decision.receivedQuantity,
			acceptedQuantity: decision.acceptedQuantity,
		};
		validateIntakeLineDecision(line);
		return { ...line, decision };
	});

	const status = resolveIntakeRequestStatus(lines);

	await repositories.intakeRequests.review({
		requestId,
		reviewerUserId: actor.userId,
		status,
		rejectionReason: input.rejectionReason,
		decisions: input.decisions,
	});
}

export async function listWithdrawalRequests(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
): Promise<WithdrawalRequestSummary[]> {
	assertOrganizationPermission(actor, organizationId, "inventory:request_withdrawal");
	return repositories.withdrawalRequests.listByOrganization(organizationId);
}

export async function getWithdrawalRequest(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	requestId: string,
): Promise<WithdrawalRequestDetail> {
	assertOrganizationPermission(actor, organizationId, "inventory:request_withdrawal");
	const request = await repositories.withdrawalRequests.getById({
		organizationId,
		requestId,
	});

	if (!request) {
		throw new NotFoundError("Solicitud de retiro no encontrada.");
	}

	return request;
}

export async function createWithdrawalRequest(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	rawInput: unknown,
): Promise<{ id: string }> {
	assertOrganizationPermission(actor, organizationId, "inventory:request_withdrawal");
	const input = parseOrThrow(() => createWithdrawalRequestSchema.parse(rawInput));
	assertUniqueVariants(input.lines);

	return repositories.withdrawalRequests.create({
		organizationId,
		submittedByUserId: actor.userId,
		notes: input.notes,
		lines: input.lines,
	});
}

export async function prepareWithdrawalRequest(
	repositories: Repositories,
	actor: Actor,
	requestId: string,
	rawInput: unknown,
): Promise<void> {
	assertPlatformRole(actor);
	const input = parseOrThrow(() => prepareWithdrawalSchema.parse(rawInput));

	const request = await repositories.withdrawalRequests.getForReview(requestId);

	if (!request) {
		throw new NotFoundError("Solicitud de retiro no encontrada.");
	}

	if (request.status !== "pending") {
		throw new ConflictError("La solicitud ya fue revisada.");
	}

	const requestedByLine = new Map(request.lines.map((line) => [line.id, line.requestedQuantity]));

	for (const decision of input.decisions) {
		const requestedQuantity = requestedByLine.get(decision.lineId);
		if (requestedQuantity === undefined) {
			throw new ValidationError("Una de las líneas no pertenece a la solicitud.");
		}
		validateWithdrawalLineDecision({
			requestedQuantity,
			preparedQuantity: decision.preparedQuantity,
			withdrawnQuantity: 0,
		});
	}

	await repositories.withdrawalRequests.prepare({
		requestId,
		reviewerUserId: actor.userId,
		decisions: input.decisions,
	});
}

/* -------------------------------------------------------------------------- */
/* Operación de la plataforma                                                 */
/* -------------------------------------------------------------------------- */

export async function listPendingIntakeRequestsForPlatform(
	repositories: Repositories,
	actor: Actor,
): Promise<IntakeRequestSummary[]> {
	assertPlatformRole(actor);
	return repositories.intakeRequests.listPendingForPlatform();
}

export async function getIntakeRequestForPlatform(
	repositories: Repositories,
	actor: Actor,
	requestId: string,
): Promise<IntakeRequestDetail> {
	assertPlatformRole(actor);
	const request = await repositories.intakeRequests.getDetailForPlatform(requestId);

	if (!request) {
		throw new NotFoundError("Solicitud de ingreso no encontrada.");
	}

	return request;
}

export async function listPendingWithdrawalsForPlatform(
	repositories: Repositories,
	actor: Actor,
): Promise<WithdrawalRequestSummary[]> {
	assertPlatformRole(actor);
	return repositories.withdrawalRequests.listPendingForPlatform();
}

export async function getWithdrawalRequestForPlatform(
	repositories: Repositories,
	actor: Actor,
	requestId: string,
): Promise<WithdrawalRequestDetail> {
	assertPlatformRole(actor);
	const request = await repositories.withdrawalRequests.getDetailForPlatform(requestId);

	if (!request) {
		throw new NotFoundError("Solicitud de retiro no encontrada.");
	}

	return request;
}

export async function completeWithdrawalRequest(
	repositories: Repositories,
	actor: Actor,
	requestId: string,
	rawInput: unknown,
): Promise<void> {
	assertPlatformRole(actor);
	const input = parseOrThrow(() => completeWithdrawalSchema.parse(rawInput));

	const request = await repositories.withdrawalRequests.getForReview(requestId);

	if (!request) {
		throw new NotFoundError("Solicitud de retiro no encontrada.");
	}

	if (request.status !== "prepared") {
		throw new ConflictError("La solicitud debe estar preparada antes de registrar la entrega.");
	}

	const preparedByLine = new Map(request.lines.map((line) => [line.id, line.preparedQuantity]));

	for (const decision of input.decisions) {
		const preparedQuantity = preparedByLine.get(decision.lineId);
		if (preparedQuantity === undefined) {
			throw new ValidationError("Una de las líneas no pertenece a la solicitud.");
		}
		if (decision.withdrawnQuantity > preparedQuantity) {
			throw new ValidationError("La cantidad entregada no puede superar la cantidad preparada.");
		}
	}

	await repositories.withdrawalRequests.complete({
		requestId,
		reviewerUserId: actor.userId,
		receivedBy: input.receivedBy,
		decisions: input.decisions,
	});
}
