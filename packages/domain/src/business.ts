import { ConflictError } from "./errors";

/**
 * Estados del negocio dentro de la plataforma.
 *
 * Un negocio puede crear su catálogo mientras está pendiente, pero no puede
 * publicar ni vender hasta que el equipo de Pídelo lo apruebe.
 */

export const BUSINESS_STATUSES = ["pending", "approved", "rejected"] as const;
export type BusinessStatus = (typeof BUSINESS_STATUSES)[number];

export const BUSINESS_STATUS_LABELS: Record<BusinessStatus, string> = {
	pending: "Pendiente de aprobación",
	approved: "Aprobado",
	rejected: "Rechazado",
};

export function canBusinessSell(status: BusinessStatus): boolean {
	return status === "approved";
}

export function assertBusinessApproved(status: BusinessStatus): void {
	if (!canBusinessSell(status)) {
		throw new ConflictError("El negocio todavía no está aprobado por Pídelo. No puede publicar ni vender productos.");
	}
}
