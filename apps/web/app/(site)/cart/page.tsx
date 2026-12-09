import { Button } from "@heroui/react";
import { getCart } from "@repo/application";
import { auth } from "@repo/auth";
import { createRepositories } from "@repo/db";
import { headers } from "next/headers";
import Link from "next/link";
import { CartPageContent } from "@/components/cart/cart-page-content";

export const dynamic = "force-dynamic";

export default async function CartPage() {
	const session = await auth.api.getSession({ headers: await headers() });

	if (!session) {
		return (
			<div className="mx-auto max-w-xl space-y-4 px-4 py-16 text-center">
				<h1 className="text-xl font-semibold">
					Inicia sesión para ver tu carrito
				</h1>
				<p className="text-muted-foreground text-sm">
					Tu carrito se guarda en tu cuenta para que puedas continuar desde
					cualquier dispositivo.
				</p>
				<Link href="/login">
					<Button>Iniciar sesión</Button>
				</Link>
			</div>
		);
	}

	const cart = await getCart(createRepositories(), session.user.id);

	return <CartPageContent initialCart={cart} />;
}
