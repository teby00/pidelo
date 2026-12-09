import {
	type Actor,
	assertOrganizationPermission,
	assertPlatformRole,
} from "@repo/application";
import { db, eq, member, user } from "@repo/db";
import {
	type BusinessPermission,
	type BusinessRole,
	ForbiddenError,
	isBusinessRole,
} from "@repo/domain";
import { auth } from "./auth";

/**
 * Construye el actor de dominio a partir de la sesión validada en servidor y
 * de las membresías reales en base de datos. Nunca usa el `organizationId`
 * enviado por el navegador.
 */
export async function getActor(headers: Headers): Promise<Actor | null> {
	const session = await auth.api.getSession({ headers });

	if (!session) return null;

	const [platformUser] = await db
		.select({ role: user.role })
		.from(user)
		.where(eq(user.id, session.user.id))
		.limit(1);

	const memberships = await db
		.select({ organizationId: member.organizationId, role: member.role })
		.from(member)
		.where(eq(member.userId, session.user.id));

	/**
	 * El equipo de Pídelo se define por el rol de plataforma en la base de
	 * datos o por la lista de correos configurada en `PLATFORM_ADMIN_EMAILS`.
	 * Así se puede habilitar un administrador sin tocar la base a mano.
	 */
	const adminEmails = (process.env.PLATFORM_ADMIN_EMAILS ?? "")
		.split(",")
		.map((email) => email.trim().toLowerCase())
		.filter(Boolean);

	const isPlatformAdmin =
		platformUser?.role === "ADMIN" ||
		adminEmails.includes((session.user.email ?? "").toLowerCase());

	return {
		userId: session.user.id,
		platformRole: isPlatformAdmin ? "ADMIN" : "USER",
		memberships: memberships
			.filter(
				(
					membership,
				): membership is { organizationId: string; role: BusinessRole } =>
					isBusinessRole(membership.role),
			)
			.map((membership) => ({
				organizationId: membership.organizationId,
				role: membership.role,
			})),
	};
}

export async function requireActor(headers: Headers): Promise<Actor> {
	const actor = await getActor(headers);

	if (!actor) {
		throw new ForbiddenError("Debes iniciar sesión.");
	}

	return actor;
}

/**
 * Valida la membresía al negocio activo y, si se indica, el permiso concreto
 * del rol (propietario/empleado).
 */
/**
 * Exige que el usuario validado sea administrador de la plataforma (equipo de
 * Pídelo). Se usa en las rutas administrativas del panel.
 */
export async function requirePlatformAdmin(headers: Headers): Promise<Actor> {
	const actor = await requireActor(headers);
	assertPlatformRole(actor);
	return actor;
}

export async function requireBusinessAccess(
	headers: Headers,
	organizationId: string,
	permission?: BusinessPermission,
): Promise<{ actor: Actor; role: BusinessRole }> {
	const actor = await requireActor(headers);

	if (permission) {
		const role = assertOrganizationPermission(
			actor,
			organizationId,
			permission,
		);
		return { actor, role };
	}

	const membership = actor.memberships.find(
		(m) => m.organizationId === organizationId,
	);

	if (!membership) {
		throw new ForbiddenError("No perteneces a este negocio.");
	}

	return { actor, role: membership.role };
}
