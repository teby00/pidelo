"use server";

import type { CartView } from "@repo/application";
import {
	addToCart,
	getCart,
	removeCartItem,
	updateCartItemQuantity,
} from "@repo/application";
import { auth } from "@repo/auth";
import { createRepositories } from "@repo/db";
import { DomainError } from "@repo/domain";
import { headers } from "next/headers";

export type CartActionResult =
	| { ok: true; cart: CartView }
	| { ok: false; error: string };

async function currentUserId(): Promise<string | null> {
	const session = await auth.api.getSession({ headers: await headers() });
	return session?.user.id ?? null;
}

function toErrorMessage(error: unknown): string {
	if (error instanceof DomainError) return error.message;
	console.error(error);
	return "No se pudo actualizar el carrito. Inténtalo de nuevo.";
}

export async function getCartAction(): Promise<CartActionResult> {
	const userId = await currentUserId();

	if (!userId) {
		return { ok: false, error: "Inicia sesión para ver tu carrito." };
	}

	try {
		const cart = await getCart(createRepositories(), userId);
		return { ok: true, cart };
	} catch (error) {
		return { ok: false, error: toErrorMessage(error) };
	}
}

export async function addToCartAction(
	variantId: string,
	quantity = 1,
): Promise<CartActionResult> {
	const userId = await currentUserId();

	if (!userId) {
		return {
			ok: false,
			error: "Inicia sesión para agregar productos al carrito.",
		};
	}

	try {
		const cart = await addToCart(createRepositories(), userId, {
			variantId,
			quantity,
		});
		return { ok: true, cart };
	} catch (error) {
		return { ok: false, error: toErrorMessage(error) };
	}
}

export async function updateCartItemAction(
	itemId: string,
	quantity: number,
): Promise<CartActionResult> {
	const userId = await currentUserId();

	if (!userId) {
		return { ok: false, error: "Inicia sesión para modificar tu carrito." };
	}

	try {
		const cart = await updateCartItemQuantity(createRepositories(), userId, {
			itemId,
			quantity,
		});
		return { ok: true, cart };
	} catch (error) {
		return { ok: false, error: toErrorMessage(error) };
	}
}

export async function removeCartItemAction(
	itemId: string,
): Promise<CartActionResult> {
	const userId = await currentUserId();

	if (!userId) {
		return { ok: false, error: "Inicia sesión para modificar tu carrito." };
	}

	try {
		const cart = await removeCartItem(createRepositories(), userId, { itemId });
		return { ok: true, cart };
	} catch (error) {
		return { ok: false, error: toErrorMessage(error) };
	}
}
