import { ConflictError, NotFoundError, ValidationError } from "@repo/domain";
import type { ZodError } from "zod";
import type { CartView, Repositories } from "../ports";
import { addToCartSchema, removeCartItemSchema, updateCartItemSchema } from "../schemas";

function parseOrThrow<T>(parse: () => T): T {
	try {
		return parse();
	} catch (error) {
		const zodError = error as ZodError;
		const first = zodError.issues?.[0];
		throw new ValidationError(first?.message ?? "Los datos enviados no son válidos.");
	}
}

async function assertVariantSellable(
	repositories: Repositories,
	variantId: string,
	requestedQuantity: number,
): Promise<void> {
	const state = await repositories.cart.getVariantSaleState(variantId);

	if (!state) {
		throw new NotFoundError("La variante seleccionada no existe.");
	}

	if (state.productDeletedAt) {
		throw new ConflictError("Este producto ya no está disponible.");
	}

	if (!state.businessApproved) {
		throw new ConflictError("El negocio de este producto aún no está aprobado.");
	}

	if (state.availableStock <= 0) {
		throw new ConflictError("Este producto está agotado.");
	}

	if (requestedQuantity > state.availableStock) {
		throw new ConflictError(`Solo quedan ${state.availableStock} unidades disponibles de esta variante.`);
	}
}

export async function getCart(repositories: Repositories, userId: string): Promise<CartView> {
	return repositories.cart.get(userId);
}

export async function addToCart(repositories: Repositories, userId: string, rawInput: unknown): Promise<CartView> {
	const input = parseOrThrow(() => addToCartSchema.parse(rawInput));

	const cart = await repositories.cart.get(userId);
	const existing = cart.items.find((item) => item.variantId === input.variantId);
	const nextQuantity = (existing?.quantity ?? 0) + input.quantity;

	await assertVariantSellable(repositories, input.variantId, nextQuantity);

	await repositories.cart.addItem({
		userId,
		variantId: input.variantId,
		quantity: input.quantity,
	});

	return repositories.cart.get(userId);
}

export async function updateCartItemQuantity(
	repositories: Repositories,
	userId: string,
	rawInput: unknown,
): Promise<CartView> {
	const input = parseOrThrow(() => updateCartItemSchema.parse(rawInput));

	if (input.quantity === 0) {
		await repositories.cart.removeItem({ userId, itemId: input.itemId });
		return repositories.cart.get(userId);
	}

	const cart = await repositories.cart.get(userId);
	const item = cart.items.find((candidate) => candidate.id === input.itemId);

	if (!item) {
		throw new NotFoundError("La línea del carrito no existe.");
	}

	await assertVariantSellable(repositories, item.variantId, input.quantity);
	await repositories.cart.setItemQuantity({
		userId,
		itemId: input.itemId,
		quantity: input.quantity,
	});

	return repositories.cart.get(userId);
}

export async function removeCartItem(repositories: Repositories, userId: string, rawInput: unknown): Promise<CartView> {
	const input = parseOrThrow(() => removeCartItemSchema.parse(rawInput));
	await repositories.cart.removeItem({ userId, itemId: input.itemId });
	return repositories.cart.get(userId);
}
