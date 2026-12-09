import { DomainError } from "@repo/domain";

export type ActionResult<T = null> = {
	data: T | null;
	error: string | null;
};

export function toErrorMessage(
	error: unknown,
	fallback = "Ocurrió un error inesperado. Inténtalo de nuevo.",
): string {
	if (error instanceof DomainError) {
		return error.message;
	}

	console.error(error);
	return fallback;
}

export function ok<T>(data: T): ActionResult<T> {
	return { data, error: null };
}

export function fail<T = null>(
	error: unknown,
	fallback?: string,
): ActionResult<T> {
	return { data: null, error: toErrorMessage(error, fallback) };
}
