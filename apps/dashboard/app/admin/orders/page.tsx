import { listPlatformOrders } from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import {
	CASH_STATUS_LABELS,
	formatMoney,
	ORDER_STATUS_LABELS,
} from "@repo/domain";
import { headers } from "next/headers";
import Link from "next/link";
import { formatDate } from "@/lib/labels";
import { repositories } from "@/lib/repositories";

export const dynamic = "force-dynamic";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

export default async function AdminOrdersPage() {
	const actor = await requirePlatformAdmin(await headers());
	const orders = await listPlatformOrders(repositories, actor);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-xl font-bold">Pedidos</h1>
				<p className="text-sm text-muted-foreground">
					Cumplimiento, entrega y cobro en efectivo de cada pedido.
				</p>
			</div>

			{orders.length === 0 ? (
				<p className="rounded-md border p-6 text-sm text-muted-foreground">
					Todavía no hay pedidos.
				</p>
			) : (
				<div className="overflow-x-auto rounded-lg border">
					<table className="w-full text-sm">
						<thead className="bg-muted/50 text-left">
							<tr>
								<th className="p-3">Pedido</th>
								<th className="p-3">Fecha</th>
								<th className="p-3">Negocios</th>
								<th className="p-3">Total</th>
								<th className="p-3">Estado</th>
								<th className="p-3">Cobro</th>
							</tr>
						</thead>
						<tbody>
							{orders.map((order) => (
								<tr key={order.id} className="border-t">
									<td className="p-3">
										<Link
											href={`/admin/orders/${order.id}`}
											className="font-medium underline underline-offset-4"
										>
											#{order.id.slice(-6).toUpperCase()}
										</Link>
										<p className="text-xs text-muted-foreground">
											{order.itemsCount}{" "}
											{order.itemsCount === 1 ? "producto" : "productos"}
										</p>
									</td>
									<td className="p-3">{formatDate(order.confirmedAt)}</td>
									<td className="p-3">
										{order.organizationNames.join(", ") || "—"}
									</td>
									<td className="p-3">{formatCup(order.totalCents)}</td>
									<td className="p-3">{ORDER_STATUS_LABELS[order.status]}</td>
									<td className="p-3">
										{CASH_STATUS_LABELS[order.cashStatus]}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
