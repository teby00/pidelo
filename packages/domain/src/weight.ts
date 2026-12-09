import { ValidationError } from "./errors";

/**
 * El peso siempre se maneja en gramos enteros. El peso del producto no incluye
 * caja ni embalaje.
 */

export function kgToGrams(kg: number): number {
	return Math.round(kg * 1000);
}

export function gramsToKg(grams: number): number {
	return grams / 1000;
}

export function assertValidGrams(grams: number, field = "peso"): void {
	if (!Number.isInteger(grams)) {
		throw new ValidationError(`El ${field} debe expresarse en gramos enteros.`);
	}
	if (grams <= 0) {
		throw new ValidationError(`El ${field} debe ser mayor que cero.`);
	}
}

export type WeightRange = {
	/** Límite inferior inclusivo, en gramos. */
	minGrams: number;
	/** Límite superior exclusivo, en gramos. `null` significa sin límite. */
	maxGrams: number | null;
};

export function totalWeightGrams(lines: ReadonlyArray<{ weightGrams: number; quantity: number }>): number {
	return lines.reduce((total, line) => {
		if (!Number.isInteger(line.quantity) || line.quantity < 0) {
			throw new ValidationError("La cantidad debe ser un entero no negativo.");
		}
		assertValidGrams(line.weightGrams);
		return total + line.weightGrams * line.quantity;
	}, 0);
}

export function findWeightRange<T extends WeightRange>(ranges: readonly T[], grams: number): T | undefined {
	return ranges.find((range) => grams >= range.minGrams && (range.maxGrams === null || grams < range.maxGrams));
}
