import type {
	IntakeRequestStatus,
	WithdrawalRequestStatus,
} from "@repo/domain";

export const intakeStatusLabels: Record<IntakeRequestStatus, string> = {
	pending: "Pendiente de revisión",
	approved: "Aprobada",
	partially_approved: "Aprobada parcialmente",
	rejected: "Rechazada",
	cancelled: "Cancelada",
};

export const withdrawalStatusLabels: Record<WithdrawalRequestStatus, string> = {
	pending: "Pendiente de preparación",
	prepared: "Preparada",
	completed: "Entregada al negocio",
	rejected: "Rechazada",
	cancelled: "Cancelada",
};

export function formatDate(value: Date | string | null): string {
	if (!value) return "—";
	return new Intl.DateTimeFormat("es-CU", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));
}
