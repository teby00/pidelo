import { ConflictError, ValidationError } from "./errors";

/**
 * Estados por los que pasa una orden de compra. El pago es siempre en efectivo
 * contra entrega, por lo que la orden nace "confirmada" y el cobro se registra
 * de forma independiente (`CashStatus`).
 */
export const ORDER_STATUSES = [
	"confirmed",
	"preparing",
	"out_for_delivery",
	"delivered",
	"completed",
	"delivery_incident",
	"rescheduled",
	"delivery_failed",
	"cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const CASH_STATUSES = [
	"awaiting_collection",
	"collected",
	"collection_failed",
	"handed_over",
	"not_required",
] as const;

export type CashStatus = (typeof CASH_STATUSES)[number];

export const DELIVERY_INCIDENT_CATEGORIES = ["customer", "operations"] as const;
export type DeliveryIncidentCategory = (typeof DELIVERY_INCIDENT_CATEGORIES)[number];

export const SETTLEMENT_STATUSES = ["pending", "paid", "cancelled"] as const;
export type SettlementStatus = (typeof SETTLEMENT_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
	confirmed: "Confirmada",
	preparing: "En preparación",
	out_for_delivery: "En reparto",
	delivered: "Entregada",
	completed: "Completada",
	delivery_incident: "Incidencia de entrega",
	rescheduled: "Reprogramada",
	delivery_failed: "Entrega fallida",
	cancelled: "Cancelada",
};

export const CASH_STATUS_LABELS: Record<CashStatus, string> = {
	awaiting_collection: "Pendiente de cobro",
	collected: "Cobrada",
	collection_failed: "Cobro fallido",
	handed_over: "Rendida a contabilidad",
	not_required: "Sin cobro",
};

export const DELIVERY_INCIDENT_LABELS: Record<DeliveryIncidentCategory, string> = {
	customer: "Causa del cliente",
	operations: "Causa operativa",
};

export const SETTLEMENT_STATUS_LABELS: Record<SettlementStatus, string> = {
	pending: "Pendiente de pago",
	paid: "Pagada",
	cancelled: "Cancelada",
};

/**
 * Transiciones permitidas del ciclo de vida. Mantenerlas explícitas evita que
 * una orden ya entregada vuelva a un estado anterior o se cancele después de
 * rendir el efectivo.
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
	confirmed: ["preparing", "cancelled"],
	preparing: ["out_for_delivery", "cancelled"],
	out_for_delivery: ["delivered", "delivery_incident", "rescheduled", "delivery_failed", "cancelled"],
	delivered: ["completed"],
	completed: [],
	delivery_incident: ["rescheduled", "delivery_failed", "cancelled"],
	rescheduled: ["out_for_delivery", "cancelled"],
	delivery_failed: ["rescheduled", "cancelled"],
	cancelled: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
	return ORDER_STATUS_TRANSITIONS[from].includes(to);
}

export function assertOrderStatusTransition(from: OrderStatus, to: OrderStatus): void {
	if (from === to) {
		throw new ConflictError("La orden ya se encuentra en ese estado.");
	}

	if (!canTransitionOrderStatus(from, to)) {
		throw new ConflictError(`No se puede pasar de "${ORDER_STATUS_LABELS[from]}" a "${ORDER_STATUS_LABELS[to]}".`);
	}
}

export function isOrderFinal(status: OrderStatus): boolean {
	return ORDER_STATUS_TRANSITIONS[status].length === 0;
}

export type DeliveryRateLike = {
	minWeightGrams: number;
	maxWeightGrams: number | null;
	feeCents: number;
};

/**
 * Devuelve la tarifa aplicable a un peso total. El rango es inclusivo por
 * abajo y exclusivo por arriba; `maxWeightGrams` nulo representa el último
 * tramo, sin límite superior.
 */
export function resolveDeliveryRate<T extends DeliveryRateLike>(
	rates: ReadonlyArray<T>,
	weightGrams: number,
): T | null {
	if (!Number.isInteger(weightGrams) || weightGrams < 0) {
		throw new ValidationError("El peso total debe expresarse en gramos enteros.");
	}

	return (
		rates.find(
			(rate) =>
				weightGrams >= rate.minWeightGrams && (rate.maxWeightGrams === null || weightGrams < rate.maxWeightGrams),
		) ?? null
	);
}

export type OrderTotals = {
	subtotalCents: number;
	deliveryFeeCents: number;
	totalCents: number;
};

export function calculateOrderTotals(input: { subtotalCents: number; deliveryFeeCents: number }): OrderTotals {
	if (!Number.isInteger(input.subtotalCents) || input.subtotalCents < 0) {
		throw new ValidationError("El subtotal debe expresarse en centavos enteros.");
	}

	if (!Number.isInteger(input.deliveryFeeCents) || input.deliveryFeeCents < 0) {
		throw new ValidationError("La tarifa de entrega debe expresarse en centavos enteros.");
	}

	return {
		subtotalCents: input.subtotalCents,
		deliveryFeeCents: input.deliveryFeeCents,
		totalCents: input.subtotalCents + input.deliveryFeeCents,
	};
}
