import { ConflictError } from "./errors";

/**
 * Un producto se publica en el marketplace únicamente cuando Pídelo ha
 * recibido y aprobado inventario para alguna de sus variantes. El borrado es
 * lógico y bloquea nuevas ventas sin destruir el historial.
 */

export type ProductVisibility = {
	deletedAt: Date | null;
	businessApproved: boolean;
	availableStock: number;
};

export function isProductSellable(product: ProductVisibility): boolean {
	return product.deletedAt === null && product.businessApproved && product.availableStock > 0;
}

export function assertProductEditable(product: { deletedAt: Date | null }): void {
	if (product.deletedAt !== null) {
		throw new ConflictError("El producto fue eliminado y ya no puede modificarse. Restáuralo antes de editarlo.");
	}
}

export type SlugSource = string;

export function slugify(value: SlugSource): string {
	return value
		.toString()
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/\s+/g, "-")
		.replace(/[^\w-]+/g, "")
		.replace(/--+/g, "-")
		.replace(/^-+/, "")
		.replace(/-+$/, "");
}
