import {
	assertBusinessRoleCan,
	type BusinessPermission,
	type BusinessRole,
	ForbiddenError,
	type PlatformRole,
} from "@repo/domain";

/**
 * Identidad ya validada contra la sesión de servidor. Nunca se construye a
 * partir de datos enviados por el navegador.
 */
export type Actor = {
	userId: string;
	platformRole: PlatformRole;
	memberships: ReadonlyArray<{
		organizationId: string;
		role: BusinessRole;
	}>;
};

export function isPlatformAdmin(actor: Actor): boolean {
	return actor.platformRole === "ADMIN";
}

export function businessRoleFor(actor: Actor, organizationId: string): BusinessRole | null {
	return actor.memberships.find((m) => m.organizationId === organizationId)?.role ?? null;
}

/** Verifica membresía, rol y permiso para el negocio indicado. */
export function assertOrganizationPermission(
	actor: Actor,
	organizationId: string,
	permission: BusinessPermission,
): BusinessRole {
	const role = businessRoleFor(actor, organizationId);

	if (!role) {
		throw new ForbiddenError("No perteneces a este negocio.");
	}

	assertBusinessRoleCan(role, permission);
	return role;
}

export function assertPlatformRole(actor: Actor): void {
	if (!isPlatformAdmin(actor)) {
		throw new ForbiddenError("Esta acción está reservada al equipo de Pídelo.");
	}
}
