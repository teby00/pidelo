import { ValidationError } from "./errors";

/**
 * Los importes monetarios se guardan como enteros en la unidad menor de la
 * moneda (centavos para CUP). El código de moneda siempre viaja con el importe.
 */

export const SUPPORTED_CURRENCIES = ["CUP"] as const;
export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

export const DEFAULT_CURRENCY: Currency = "CUP";

export type Money = {
	amountCents: number;
	currency: Currency;
};

export function assertValidCents(amountCents: number, field = "importe"): void {
	if (!Number.isInteger(amountCents)) {
		throw new ValidationError(`El ${field} debe expresarse en centavos enteros.`);
	}
	if (amountCents < 0) {
		throw new ValidationError(`El ${field} no puede ser negativo.`);
	}
}

export function toCents(amount: number): number {
	return Math.round(amount * 100);
}

export function fromCents(amountCents: number): number {
	return amountCents / 100;
}

export function money(amountCents: number, currency: Currency = DEFAULT_CURRENCY): Money {
	assertValidCents(amountCents);
	return { amountCents, currency };
}

export function addMoney(a: Money, b: Money): Money {
	if (a.currency !== b.currency) {
		throw new ValidationError("No se pueden sumar importes de monedas distintas.");
	}
	return money(a.amountCents + b.amountCents, a.currency);
}

export function multiplyMoney(value: Money, quantity: number): Money {
	if (!Number.isInteger(quantity) || quantity < 0) {
		throw new ValidationError("La cantidad debe ser un entero no negativo.");
	}
	return money(value.amountCents * quantity, value.currency);
}

const cupFormatter = new Intl.NumberFormat("es-CU", {
	style: "currency",
	currency: "CUP",
	minimumFractionDigits: 2,
});

export function formatMoney(value: Money): string {
	return cupFormatter.format(value.amountCents / 100);
}
