"use server";

import { createOrder } from "@repo/application";
import { auth } from "@repo/auth";
import { createRepositories } from "@repo/db";
import { DomainError } from "@repo/domain";
import { headers } from "next/headers";

export type CreateOrderActionResult =
	| { ok: true; orderId: string }
	| { ok: false; error: string };

function toErrorMessage(error: unknown): string {
	if (error instanceof DomainError) return error.message;
	console.error(error);
	return "No se pudo confirmar el pedido. Inténtalo de nuevo.";
}

function actorFromSession(session: {
	user: { id: string; role?: string | null };
}) {
	return {
		userId: session.user.id,
		platformRole:
			session.user.role === "ADMIN" ? ("ADMIN" as const) : ("USER" as const),
		memberships: [],
	};
}

export async function createOrderAction(input: {
	zoneId: string;
	address: string;
	recipientName: string;
	recipientPhone: string;
	notes: string;
}): Promise<CreateOrderActionResult> {
	const session = await auth.api.getSession({ headers: await headers() });

	if (!session) {
		return { ok: false, error: "Inicia sesión para confirmar tu compra." };
	}

	try {
		const result = await createOrder(
			createRepositories(),
			actorFromSession(session),
			input,
		);
		return { ok: true, orderId: result.orderId };
	} catch (error) {
		return { ok: false, error: toErrorMessage(error) };
	}
}
