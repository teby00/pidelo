import { ConflictError, ValidationError } from "@repo/domain";
import type { ZodError } from "zod";
import { type Actor, assertOrganizationPermission, assertPlatformRole } from "../actor";
import type { BusinessSummary, Repositories } from "../ports";
import { businessApplicationSchema, reviewBusinessSchema } from "../schemas";

function parseOrThrow<T>(parse: () => T): T {
	try {
		return parse();
	} catch (error) {
		const zodError = error as ZodError;
		const first = zodError.issues?.[0];
		throw new ValidationError(first?.message ?? "Los datos enviados no son válidos.");
	}
}

/**
 * Registra la solicitud de acceso de un negocio. En este punto se crea la
 * organización, la membresía de propietario y el perfil del negocio en estado
 * pendiente; el marketplace no lo mostrará hasta que Pídelo lo apruebe.
 */
export async function submitBusinessApplication(
	repositories: Repositories,
	actor: Actor,
	rawInput: unknown,
): Promise<{ organizationId: string; businessId: string }> {
	const input = parseOrThrow(() => businessApplicationSchema.parse(rawInput));

	const existing = await repositories.business.findForUser(actor.userId);

	if (existing && existing.status !== "rejected") {
		throw new ConflictError(
			existing.status === "pending"
				? "Ya tienes una solicitud de negocio en revisión."
				: "Ya tienes un negocio aprobado en Pídelo.",
		);
	}

	return repositories.business.submitApplication({
		userId: actor.userId,
		name: input.name,
		description: input.description,
		phone: input.phone,
		address: input.address,
		contactEmail: input.contactEmail || null,
	});
}

export async function listPendingBusinesses(repositories: Repositories, actor: Actor): Promise<BusinessSummary[]> {
	assertPlatformRole(actor);
	return repositories.business.listPending();
}

export async function listAllBusinesses(repositories: Repositories, actor: Actor): Promise<BusinessSummary[]> {
	assertPlatformRole(actor);
	return repositories.business.listAll();
}

export async function getBusinessForOrganization(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
): Promise<BusinessSummary | null> {
	assertOrganizationPermission(actor, organizationId, "catalog:read");
	return repositories.business.getByOrganizationId(organizationId);
}

export async function reviewBusinessApplication(
	repositories: Repositories,
	actor: Actor,
	businessId: string,
	rawInput: unknown,
): Promise<void> {
	assertPlatformRole(actor);
	const input = parseOrThrow(() => reviewBusinessSchema.parse(rawInput));

	if (!input.approved && !input.rejectionReason) {
		throw new ValidationError("Indica el motivo del rechazo.");
	}

	await repositories.business.review({
		businessId,
		reviewerUserId: actor.userId,
		approved: input.approved,
		rejectionReason: input.approved ? null : input.rejectionReason,
	});
}
