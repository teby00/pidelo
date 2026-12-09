import { ValidationError } from "./errors";

/**
 * Reglas del almacén central. Solo las cantidades aceptadas por Pídelo al
 * recibir la mercancía se consideran vendibles y quedan atribuidas al negocio
 * que las entregó.
 */

export const INTAKE_REQUEST_STATUSES = ["pending", "approved", "partially_approved", "rejected", "cancelled"] as const;
export type IntakeRequestStatus = (typeof INTAKE_REQUEST_STATUSES)[number];

export const WITHDRAWAL_REQUEST_STATUSES = ["pending", "prepared", "completed", "rejected", "cancelled"] as const;
export type WithdrawalRequestStatus = (typeof WITHDRAWAL_REQUEST_STATUSES)[number];

export const INVENTORY_MOVEMENT_TYPES = [
	"intake_accepted",
	"withdrawal",
	"dispatch",
	"return",
	"reservation",
	"reservation_release",
	"adjustment",
	"damaged",
] as const;
export type InventoryMovementType = (typeof INVENTORY_MOVEMENT_TYPES)[number];

export type IntakeLineDecision = {
	requestedQuantity: number;
	receivedQuantity: number;
	acceptedQuantity: number;
};

export function assertNonNegativeInteger(value: number, field: string): void {
	if (!Number.isInteger(value) || value < 0) {
		throw new ValidationError(`${field} debe ser un entero no negativo.`);
	}
}

/** La decisión de recepción no puede aceptar más de lo que se recibió ni de lo solicitado. */
export function validateIntakeLineDecision(line: IntakeLineDecision): void {
	assertNonNegativeInteger(line.requestedQuantity, "La cantidad solicitada");
	assertNonNegativeInteger(line.receivedQuantity, "La cantidad recibida");
	assertNonNegativeInteger(line.acceptedQuantity, "La cantidad aceptada");

	if (line.receivedQuantity > line.requestedQuantity) {
		throw new ValidationError("La cantidad recibida no puede superar la cantidad solicitada.");
	}

	if (line.acceptedQuantity > line.receivedQuantity) {
		throw new ValidationError("La cantidad aceptada no puede superar la cantidad recibida.");
	}
}

export function resolveIntakeRequestStatus(lines: ReadonlyArray<IntakeLineDecision>): IntakeRequestStatus {
	if (lines.length === 0) {
		throw new ValidationError("La solicitud no tiene líneas.");
	}

	for (const line of lines) {
		validateIntakeLineDecision(line);
	}

	const accepted = lines.reduce((total, line) => total + line.acceptedQuantity, 0);
	const requested = lines.reduce((total, line) => total + line.requestedQuantity, 0);

	if (accepted === 0) return "rejected";
	if (accepted >= requested) return "approved";
	return "partially_approved";
}

export type WithdrawalLineDecision = {
	requestedQuantity: number;
	preparedQuantity: number;
	withdrawnQuantity: number;
};

export function validateWithdrawalLineDecision(line: WithdrawalLineDecision): void {
	assertNonNegativeInteger(line.requestedQuantity, "La cantidad solicitada");
	assertNonNegativeInteger(line.preparedQuantity, "La cantidad preparada");
	assertNonNegativeInteger(line.withdrawnQuantity, "La cantidad entregada");

	if (line.preparedQuantity > line.requestedQuantity) {
		throw new ValidationError("La cantidad preparada no puede superar la cantidad solicitada.");
	}

	if (line.withdrawnQuantity > line.preparedQuantity) {
		throw new ValidationError("La cantidad entregada no puede superar la cantidad preparada.");
	}
}

export type InventoryQuantity = {
	quantityOnHand: number;
	quantityReserved: number;
};

export function availableQuantity(item: InventoryQuantity): number {
	return Math.max(0, item.quantityOnHand - item.quantityReserved);
}

export function canFulfil(item: InventoryQuantity, requested: number): boolean {
	return availableQuantity(item) >= requested;
}
