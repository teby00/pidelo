import { Button } from "@heroui/react";
import { getCart, listActiveDeliveryZones } from "@repo/application";
import { auth } from "@repo/auth";
import { createRepositories } from "@repo/db";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/cart/checkout-form";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
	const session = await auth.api.getSession({ headers: await headers() });

	if (!session) {
		redirect("/login?redirect=/checkout");
	}

	const repositories = createRepositories();
	const [cart, zones] = await Promise.all([
		getCart(repositories, session.user.id),
		listActiveDeliveryZones(repositories),
	]);

	if (cart.items.length === 0) {
		redirect("/cart");
	}

	const defaultName = (session.user as { name?: string | null }).name ?? "";
	const defaultPhone = (session.user as { phone?: string | null }).phone ?? "";

	if (zones.length === 0) {
		return (
			<div className="mx-auto max-w-xl space-y-4 px-4 py-16 text-center">
				<h1 className="text-xl font-semibold">
					La entrega aún no está configurada
				</h1>
				<p className="text-muted-foreground text-sm">
					No hay zonas de entrega activas. El equipo de Pídelo debe configurar
					las tarifas antes de recibir pedidos.
				</p>
				<Link href="/cart">
					<Button variant="tertiary">Volver al carrito</Button>
				</Link>
			</div>
		);
	}

	return (
		<CheckoutForm
			cart={cart}
			zones={zones}
			defaultName={defaultName}
			defaultPhone={defaultPhone}
		/>
	);
}
