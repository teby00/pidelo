import {
	listPendingBusinesses,
	listPendingIntakeRequestsForPlatform,
	listPendingWithdrawalsForPlatform,
	listPlatformOrders,
	listPlatformSettlements,
} from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { headers } from "next/headers";
import Link from "next/link";
import { repositories } from "@/lib/repositories";

export default async function AdminHome() {
	const actor = await requirePlatformAdmin(await headers());
	const [businesses, intakeRequests, withdrawalRequests, orders, settlements] =
		await Promise.all([
			listPendingBusinesses(repositories, actor),
			listPendingIntakeRequestsForPlatform(repositories, actor),
			listPendingWithdrawalsForPlatform(repositories, actor),
			listPlatformOrders(repositories, actor),
			listPlatformSettlements(repositories, actor),
		]);

	const activeOrders = orders.filter(
		(order) => order.status !== "completed" && order.status !== "cancelled",
	);
	const awaitingCash = orders.filter(
		(order) => order.cashStatus === "collected",
	);
	const pendingSettlements = settlements.filter(
		(settlement) => settlement.status === "pending",
	);

	const cards = [
		{
			href: "/admin/businesses",
			title: "Negocios pendientes",
			count: businesses.length,
			description: "Solicitudes de acceso que esperan revisión.",
		},
		{
			href: "/admin/intake-requests",
			title: "Ingresos por recibir",
			count: intakeRequests.length,
			description: "Mercancía que los negocios llevarán al almacén.",
		},
		{
			href: "/admin/withdrawal-requests",
			title: "Retiros por atender",
			count: withdrawalRequests.length,
			description: "Solicitudes pendientes de preparar o entregar.",
		},
		{
			href: "/admin/orders",
			title: "Pedidos activos",
			count: activeOrders.length,
			description: "Órdenes en preparación, reparto o incidencia.",
		},
		{
			href: "/admin/orders",
			title: "Efectivo por rendir",
			count: awaitingCash.length,
			description: "Cobros realizados pendientes de entregar a contabilidad.",
		},
		{
			href: "/admin/settlements",
			title: "Liquidaciones pendientes",
			count: pendingSettlements.length,
			description: "Netos calculados que esperan confirmación de pago.",
		},
	];

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-xl font-bold">Operación de Pídelo</h1>
				<p className="text-sm text-muted-foreground">
					Aprueba negocios, recibe inventario y entrega retiros desde un solo
					lugar.
				</p>
			</div>

			<div className="grid gap-4 sm:grid-cols-3">
				{cards.map((card) => (
					<Link
						key={card.href}
						href={card.href}
						className="space-y-2 rounded-lg border p-5 transition-colors hover:bg-muted/40"
					>
						<p className="text-sm font-medium text-muted-foreground">
							{card.title}
						</p>
						<p className="text-3xl font-bold">{card.count}</p>
						<p className="text-sm text-muted-foreground">{card.description}</p>
					</Link>
				))}
			</div>
		</div>
	);
}
