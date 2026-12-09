import { formatMoney, ORDER_STATUS_LABELS } from "@repo/domain";
import { Badge } from "@repo/ui/components/badge";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ErrorUiComponent } from "@/components/ErrorUiComponent";
import { formatDate } from "@/lib/labels";
import { getOrganizationOrder } from "../services";

export const dynamic = "force-dynamic";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

export default async function OrganizationOrderDetailPage(props: {
	params: Promise<{ organizationId: string; orderId: string }>;
}) {
	const { organizationId, orderId } = await props.params;
	const { data, error } = await getOrganizationOrder(organizationId, orderId);

	if (error) {
		return <ErrorUiComponent message={error} />;
	}

	if (!data) {
		notFound();
	}

	const order = data;

	return (
		<div className="space-y-4 p-8">
			<div>
				<Link
					href={`/${organizationId}/orders`}
					className="text-sm text-muted-foreground underline underline-offset-4"
				>
					← Pedidos
				</Link>
				<div className="mt-2 flex flex-wrap items-center gap-3">
					<h1 className="text-lg font-bold">
						Pedido #{order.id.slice(-6).toUpperCase()}
					</h1>
					<Badge variant="outline">{ORDER_STATUS_LABELS[order.status]}</Badge>
				</div>
				<p className="text-sm text-muted-foreground">
					Confirmado el {formatDate(order.confirmedAt)}
				</p>
			</div>

			<div className="rounded-md border">
				<table className="w-full text-sm">
					<thead className="bg-muted/50 text-left">
						<tr>
							<th className="p-3">Producto</th>
							<th className="p-3">Cantidad</th>
							<th className="p-3 text-right">Bruto</th>
							<th className="p-3 text-right">Comisión</th>
							<th className="p-3 text-right">Neto</th>
						</tr>
					</thead>
					<tbody>
						{order.items.map((item) => (
							<tr key={item.id} className="border-t">
								<td className="p-3">
									<p className="font-medium">{item.productTitle}</p>
									<p className="text-xs text-muted-foreground">
										SKU {item.variantSku}
									</p>
								</td>
								<td className="p-3">{item.quantity}</td>
								<td className="p-3 text-right">
									{formatCup(item.lineGrossCents)}
								</td>
								<td className="p-3 text-right">
									{formatCup(item.commissionCents)}
								</td>
								<td className="p-3 text-right">
									{formatCup(item.lineNetCents)}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<div className="ml-auto max-w-sm space-y-1 rounded-md border p-4 text-sm">
				<div className="flex justify-between">
					<span className="text-muted-foreground">Bruto</span>
					<span>{formatCup(order.subtotalCents)}</span>
				</div>
				<div className="flex justify-between">
					<span className="text-muted-foreground">Comisión Pídelo</span>
					<span>{formatCup(order.commissionCents)}</span>
				</div>
				<div className="flex justify-between font-semibold">
					<span>Neto para tu negocio</span>
					<span>{formatCup(order.businessNetCents)}</span>
				</div>
			</div>
		</div>
	);
}
