import { formatMoney, ORDER_STATUS_LABELS } from "@repo/domain";
import { Badge } from "@repo/ui/components/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@repo/ui/components/table";
import Link from "next/link";
import { ErrorUiComponent } from "@/components/ErrorUiComponent";
import { formatDate } from "@/lib/labels";
import { getOrganizationOrders } from "./services";

export const dynamic = "force-dynamic";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

export default async function OrganizationOrdersPage(props: {
	params: Promise<{ organizationId: string }>;
}) {
	const { organizationId } = await props.params;
	const { data, error } = await getOrganizationOrders(organizationId);

	if (error) {
		return <ErrorUiComponent message={error} />;
	}

	const orders = data ?? [];

	return (
		<div className="space-y-4 p-8">
			<div>
				<h1 className="text-lg font-bold">Pedidos</h1>
				<p className="text-sm text-muted-foreground">
					Líneas de pedido con productos de tu negocio. Solo ves tus propios
					importes.
				</p>
			</div>

			{orders.length === 0 ? (
				<p className="rounded-md border p-6 text-sm text-muted-foreground">
					Todavía no hay pedidos con tus productos.
				</p>
			) : (
				<div className="rounded-md border">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Pedido</TableHead>
								<TableHead>Fecha</TableHead>
								<TableHead>Estado</TableHead>
								<TableHead>Líneas</TableHead>
								<TableHead className="text-right">Importe</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{orders.map((order) => (
								<TableRow key={order.id}>
									<TableCell>
										<Link
											href={`/${organizationId}/orders/${order.id}`}
											className="font-medium underline underline-offset-4"
										>
											#{order.id.slice(-6).toUpperCase()}
										</Link>
									</TableCell>
									<TableCell>{formatDate(order.confirmedAt)}</TableCell>
									<TableCell>
										<Badge variant="outline">
											{ORDER_STATUS_LABELS[order.status]}
										</Badge>
									</TableCell>
									<TableCell>{order.itemsCount}</TableCell>
									<TableCell className="text-right">
										{formatCup(order.subtotalCents)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>
			)}
		</div>
	);
}
