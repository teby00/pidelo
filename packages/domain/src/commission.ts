import { assertValidCents } from "./money";

/**
 * Comisión fija de Pídelo sobre la venta. Se expresa en puntos base para
 * evitar aritmética de punto flotante: 1500 = 15%.
 *
 * La tasa se congela en cada línea de venta, por lo que un cambio futuro
 * de esta constante no reescribe el historial.
 */
export const COMMISSION_BASIS_POINTS = 1500;

export type CommissionBreakdown = {
	grossCents: number;
	commissionCents: number;
	netCents: number;
	basisPoints: number;
};

export function calculateCommission(
	grossCents: number,
	basisPoints: number = COMMISSION_BASIS_POINTS,
): CommissionBreakdown {
	assertValidCents(grossCents, "importe bruto");

	if (!Number.isInteger(basisPoints) || basisPoints < 0 || basisPoints > 10_000) {
		throw new Error("La tasa de comisión debe ser un entero entre 0 y 10000 puntos base.");
	}

	const commissionCents = Math.round((grossCents * basisPoints) / 10_000);

	return {
		grossCents,
		commissionCents,
		netCents: grossCents - commissionCents,
		basisPoints,
	};
}

export function formatCommissionRate(basisPoints: number = COMMISSION_BASIS_POINTS): string {
	return `${(basisPoints / 100).toLocaleString("es-CU", {
		maximumFractionDigits: 2,
	})}%`;
}
