import { ForbiddenError } from "./errors";

/**
 * Roles por negocio (membresía) y roles de plataforma.
 *
 * Propietario y empleado pueden operar el negocio; gestionar usuarios y
 * cambiar la configuración queda reservado al propietario. La recepción de
 * inventario, la preparación y entrega de pedidos y la aprobación de negocios
 * son funciones de la plataforma.
 */

export const BUSINESS_ROLES = ["owner", "employee"] as const;
export type BusinessRole = (typeof BUSINESS_ROLES)[number];

export const BUSINESS_ROLE_LABELS: Record<BusinessRole, string> = {
	owner: "Propietario",
	employee: "Empleado",
};

export const PLATFORM_ROLES = ["ADMIN", "USER"] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];

export const BUSINESS_PERMISSIONS = [
	"catalog:read",
	"catalog:write",
	"inventory:read",
	"inventory:request_intake",
	"inventory:request_withdrawal",
	"sales:read",
	"business:manage_users",
	"business:manage_settings",
] as const;
export type BusinessPermission = (typeof BUSINESS_PERMISSIONS)[number];

const OWNER_PERMISSIONS: readonly BusinessPermission[] = BUSINESS_PERMISSIONS;

const EMPLOYEE_PERMISSIONS: readonly BusinessPermission[] = [
	"catalog:read",
	"catalog:write",
	"inventory:read",
	"inventory:request_intake",
	"inventory:request_withdrawal",
	"sales:read",
];

export const ROLE_PERMISSIONS: Record<BusinessRole, readonly BusinessPermission[]> = {
	owner: OWNER_PERMISSIONS,
	employee: EMPLOYEE_PERMISSIONS,
};

export function isBusinessRole(value: string): value is BusinessRole {
	return (BUSINESS_ROLES as readonly string[]).includes(value);
}

export function businessRoleCan(role: BusinessRole, permission: BusinessPermission): boolean {
	return ROLE_PERMISSIONS[role].includes(permission);
}

export function assertBusinessRoleCan(role: BusinessRole, permission: BusinessPermission): void {
	if (!businessRoleCan(role, permission)) {
		throw new ForbiddenError(`El rol "${BUSINESS_ROLE_LABELS[role]}" no puede realizar esta acción.`);
	}
}
