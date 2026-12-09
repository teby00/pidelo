/**
 * Errores de dominio. No dependen de Next.js, Drizzle ni de la capa HTTP.
 * La presentación decide cómo traducirlos (403, 404, 409, 422...).
 */

export type DomainErrorCode = "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "VALIDATION";

export class DomainError extends Error {
	readonly code: DomainErrorCode;

	constructor(code: DomainErrorCode, message: string) {
		super(message);
		this.name = "DomainError";
		this.code = code;
	}
}

export class ForbiddenError extends DomainError {
	constructor(message = "No tienes permisos para realizar esta acción.") {
		super("FORBIDDEN", message);
		this.name = "ForbiddenError";
	}
}

export class NotFoundError extends DomainError {
	constructor(message = "El recurso solicitado no existe.") {
		super("NOT_FOUND", message);
		this.name = "NotFoundError";
	}
}

export class ConflictError extends DomainError {
	constructor(message: string) {
		super("CONFLICT", message);
		this.name = "ConflictError";
	}
}

export class ValidationError extends DomainError {
	constructor(message: string) {
		super("VALIDATION", message);
		this.name = "ValidationError";
	}
}
