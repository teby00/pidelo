import { getPlatformOrder } from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import {
	CASH_STATUS_LABELS,
	DELIVERY_INCIDENT_LABELS,
	formatMoney,
	ORDER_STATUS_LABELS,
	ORDER_STATUS_TRANSITIONS,
} from "@repo/domain";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate } from "@/lib/labels";
import { repositories } from "@/lib/repositories";
import {
	collectCashAction,
	handoverCashAction,
	recordAttemptAction,
	updateStatusAction,
} from "../actions";

export const dynamic = "force-dynamic";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

export default async function AdminOrderDetailPage(props: {
	params: Promise<{ orderId: string }>;
	searchParams: Promise<{ error?: string; ok?: string }>;
}) {
	const { error, ok } = await props.searchParams;
	const actor = await requirePlatformAdmin(await headers());
	const order = await getPlatformOrder(
		repositories,
		actor,
		(await props.params).orderId,
	);

	if (!order) {
		notFound();
	}

	const nextStatuses = ORDER_STATUS_TRANSITIONS[order.status];
	const canCollect =
		(order.cashStatus === "awaiting_collection" ||
			order.cashStatus === "collection_failed") &&
		(order.status === "delivered" || order.status === "completed");

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<Link
						href="/admin/orders"
						className="text-sm text-muted-foreground underline underline-offset-4"
					>
						← Pedidos
					</Link>
					<h1 className="text-xl font-bold">
						Pedido #{order.id.slice(-6).toUpperCase()}
					</h1>
					<p className="text-sm text-muted-foreground">
						Confirmado el {formatDate(order.confirmedAt)}
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Badge>{ORDER_STATUS_LABELS[order.status]}</Badge>
					<Badge variant="outline">
						{CASH_STATUS_LABELS[order.cashStatus]}
					</Badge>
				</div>
			</div>

			{error && (
				<p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
					{error}
				</p>
			)}
			{ok && (
				<p className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
					Acción registrada.
				</p>
			)}

			<div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
				<div className="space-y-6">
					<section className="space-y-3">
						<h2 className="font-semibold">Productos</h2>
						<div className="overflow-x-auto rounded-lg border">
							<table className="w-full text-sm">
								<thead className="bg-muted/50 text-left">
									<tr>
										<th className="p-3">Producto</th>
										<th className="p-3">Cant.</th>
										<th className="p-3">Bruto</th>
										<th className="p-3">Comisión</th>
										<th className="p-3">Neto</th>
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
											<td className="p-3">{formatCup(item.lineGrossCents)}</td>
											<td className="p-3">{formatCup(item.commissionCents)}</td>
											<td className="p-3">{formatCup(item.lineNetCents)}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
						<div className="ml-auto max-w-sm space-y-1 text-sm">
							<div className="flex justify-between">
								<span className="text-muted-foreground">Subtotal</span>
								<span>{formatCup(order.subtotalCents)}</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Entrega</span>
								<span>{formatCup(order.deliveryFeeCents)}</span>
							</div>
							<div className="flex justify-between font-semibold">
								<span>Total</span>
								<span>{formatCup(order.totalCents)}</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Comisión Pídelo</span>
								<span>{formatCup(order.commissionCents)}</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Neto negocios</span>
								<span>{formatCup(order.businessNetCents)}</span>
							</div>
						</div>
					</section>

					<section className="space-y-2">
						<h2 className="font-semibold">Entrega</h2>
						<dl className="grid gap-2 text-sm sm:grid-cols-2">
							<div>
								<dt className="text-muted-foreground">Zona</dt>
								<dd>{order.deliveryZoneName}</dd>
							</div>
							<div>
								<dt className="text-muted-foreground">Recibe</dt>
								<dd>{order.recipientName}</dd>
							</div>
							<div>
								<dt className="text-muted-foreground">Teléfono</dt>
								<dd>{order.recipientPhone ?? "—"}</dd>
							</div>
							<div>
								<dt className="text-muted-foreground">Peso total</dt>
								<dd>{(order.totalWeightGrams / 1000).toFixed(2)} kg</dd>
							</div>
							<div className="sm:col-span-2">
								<dt className="text-muted-foreground">Dirección</dt>
								<dd>{order.deliveryAddress}</dd>
							</div>
							{order.deliveryNotes && (
								<div className="sm:col-span-2">
									<dt className="text-muted-foreground">Notas</dt>
									<dd>{order.deliveryNotes}</dd>
								</div>
							)}
						</dl>
					</section>

					<section className="space-y-2">
						<h2 className="font-semibold">Historial</h2>
						<ol className="space-y-1 text-sm">
							{order.history.map((entry) => (
								<li key={entry.id} className="flex gap-3">
									<span className="w-40 shrink-0 text-xs text-muted-foreground">
										{formatDate(entry.createdAt)}
									</span>
									<span>{ORDER_STATUS_LABELS[entry.status]}</span>
									{entry.note && (
										<span className="text-muted-foreground">
											· {entry.note}
										</span>
									)}
								</li>
							))}
						</ol>
					</section>

					{order.attempts.length > 0 && (
						<section className="space-y-2">
							<h2 className="font-semibold">Intentos de entrega</h2>
							<ul className="space-y-2 text-sm">
								{order.attempts.map((attempt) => (
									<li key={attempt.id} className="rounded-md border p-3">
										<p className="font-medium">
											Intento {attempt.attemptNumber} ·{" "}
											{DELIVERY_INCIDENT_LABELS[attempt.category]}
										</p>
										<p>{attempt.reason}</p>
										{attempt.notes && (
											<p className="text-muted-foreground text-xs">
												{attempt.notes}
											</p>
										)}
									</li>
								))}
							</ul>
						</section>
					)}
				</div>

				<aside className="space-y-6">
					{nextStatuses.length > 0 && (
						<section className="space-y-3 rounded-lg border p-4">
							<h2 className="font-semibold">Actualizar estado</h2>
							<form action={updateStatusAction} className="space-y-2">
								<input type="hidden" name="orderId" value={order.id} />
								<select
									name="status"
									className="w-full rounded-md border bg-transparent p-2 text-sm"
									defaultValue={nextStatuses[0]}
								>
									{nextStatuses.map((status) => (
										<option key={status} value={status}>
											{ORDER_STATUS_LABELS[status]}
										</option>
									))}
								</select>
								<Input name="note" placeholder="Nota (opcional)" />
								<Button type="submit" className="w-full">
									Guardar estado
								</Button>
							</form>
						</section>
					)}

					{order.status === "out_for_delivery" && (
						<section className="space-y-3 rounded-lg border p-4">
							<h2 className="font-semibold">Registrar intento fallido</h2>
							<form action={recordAttemptAction} className="space-y-2">
								<input type="hidden" name="orderId" value={order.id} />
								<select
									name="category"
									className="w-full rounded-md border bg-transparent p-2 text-sm"
								>
									<option value="operations">Causa operativa</option>
									<option value="customer">Causa del cliente</option>
								</select>
								<Input name="reason" placeholder="Motivo" required />
								<Input name="courierName" placeholder="Repartidor" />
								<Input name="notes" placeholder="Notas (opcional)" />
								<Button type="submit" variant="outline" className="w-full">
									Registrar intento
								</Button>
							</form>
							<p className="text-xs text-muted-foreground">
								Una causa del cliente genera una amonestación para su próximo
								envío.
							</p>
						</section>
					)}

					<section className="space-y-3 rounded-lg border p-4">
						<h2 className="font-semibold">Cobro en efectivo</h2>
						{order.cashCollection ? (
							<div className="space-y-1 text-sm">
								<p>
									Cobrado: {formatCup(order.cashCollection.amountCents)} el{" "}
									{formatDate(order.cashCollection.collectedAt)}
								</p>
								{order.cashHandover ? (
									<p className="text-muted-foreground">
										Rendido el {formatDate(order.cashHandover.handedAt)}
									</p>
								) : null}
							</div>
						) : (
							<p className="text-sm text-muted-foreground">
								Sin cobranza registrada.
							</p>
						)}

						{canCollect && (
							<form action={collectCashAction} className="space-y-2">
								<input type="hidden" name="orderId" value={order.id} />
								<Label htmlFor={`collect-${order.id}`}>Confirmar cobro</Label>
								<Input
									id={`collect-${order.id}`}
									name="notes"
									placeholder="Notas (opcional)"
								/>
								<Button type="submit" className="w-full">
									Registrar cobranza
								</Button>
							</form>
						)}

						{order.cashStatus === "collected" && (
							<form action={handoverCashAction} className="space-y-2">
								<input type="hidden" name="orderId" value={order.id} />
								<Input name="notes" placeholder="Notas de rendición" />
								<Button type="submit" variant="outline" className="w-full">
									Rendir a contabilidad
								</Button>
							</form>
						)}
					</section>
				</aside>
			</div>
		</div>
	);
}
