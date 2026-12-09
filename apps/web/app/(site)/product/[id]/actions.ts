"use server";

import { auth } from "@repo/auth";
import { cart, db, eq } from "@repo/db";
import { headers } from "next/headers";

export async function addToCart() {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session) {
		return { data: null, error: "No se ha iniciado sesión" };
	}

	try {
		const cartData = await db
			.select()
			.from(cart)
			.where(eq(cart.userId, session.user.id))
			.limit(1);
	} catch (e) {
		console.error(e);
		return { data: null, error: "Error al agregar al carrito" };
	}
}
