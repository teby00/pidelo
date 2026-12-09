import { Button } from "@heroui/react";
import { listCustomerOrders } from "@repo/application";
import { auth } from "@repo/auth";
import { createRepositories } from "@repo/db";
import { formatMoney, ORDER_STATUS_LABELS } from "@repo/domain";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

function formatDate(value: Date) {
	return new Intl.DateTimeFormat("es-CU", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(value);
}

export default async function OrdersPage() {
	const session = await auth.api.getSession({ headers: await headers() });

	if (!session) {
		redirect("/login?redirect=/orders");
	}

	const orders = await listCustomerOrders(createRepositories(), {
		userId: session.user.id,
		platformRole: "USER",
		memberships: [],
	});

	return (
		<div className="space-y-5 px-4">
			<div className="space-y-1">
				<h1 className="text-2xl font-semibold">Mis pedidos</h1>
				<p className="text-muted-foreground text-sm">
					Consulta el estado de tus compras y tu historial de entregas.
				</p>
			</div>

			{orders.length === 0 ? (
				<div className="text-muted-foreground space-y-4 rounded-lg border border-dashed p-10 text-center text-sm">
					<p>Todavía no has realizado ningún pedido.</p>
					<Link href="/products">
						<Button>Explorar el catálogo</Button>
					</Link>
				</div>
			) : (
				<div className="space-y-3">
					{orders.map((order) => (
						<Link
							key={order.id}
							href={`/orders/${order.id}`}
							className="block rounded-lg border p-4 transition-colors hover:border-foreground/40"
						>
							<div className="flex flex-wrap items-start justify-between gap-2">
								<div>
									<p className="font-medium">
										Pedido #{order.id.slice(-6).toUpperCase()}
									</p>
									<p className="text-muted-foreground text-xs">
										{formatDate(order.confirmedAt)} · {order.itemsCount}{" "}
										{order.itemsCount === 1 ? "producto" : "productos"}
									</p>
								</div>
								<div className="text-right">
									<p className="font-semibold">{formatCup(order.totalCents)}</p>
									<p className="text-muted-foreground text-xs">
										{ORDER_STATUS_LABELS[order.status]}
									</p>
								</div>
							</div>
							<p className="text-muted-foreground mt-2 text-xs">
								{order.organizationNames.join(" · ")}
							</p>
						</Link>
					))}
				</div>
			)}
		</div>
	);
}
