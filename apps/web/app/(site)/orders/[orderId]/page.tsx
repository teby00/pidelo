import { getCustomerOrder } from "@repo/application";
import { auth } from "@repo/auth";
import { createRepositories } from "@repo/db";
import {
	CASH_STATUS_LABELS,
	formatMoney,
	ORDER_STATUS_LABELS,
} from "@repo/domain";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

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

export default async function OrderDetailPage(props: {
	params: Promise<{ orderId: string }>;
}) {
	const session = await auth.api.getSession({ headers: await headers() });

	if (!session) {
		redirect("/login");
	}

	const { orderId } = await props.params;
	const order = await getCustomerOrder(
		createRepositories(),
		{
			userId: session.user.id,
			platformRole: "USER",
			memberships: [],
		},
		orderId,
	);

	if (!order) {
		notFound();
	}

	return (
		<div className="space-y-6 px-4">
			<Link
				href="/orders"
				className="text-muted-foreground text-sm underline underline-offset-4"
			>
				← Volver a mis pedidos
			</Link>

			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h1 className="text-2xl font-semibold">
						Pedido #{order.id.slice(-6).toUpperCase()}
					</h1>
					<p className="text-muted-foreground text-sm">
						Confirmado el {formatDate(order.confirmedAt)}
					</p>
				</div>
				<div className="text-right">
					<p className="font-semibold">{ORDER_STATUS_LABELS[order.status]}</p>
					<p className="text-muted-foreground text-xs">
						{CASH_STATUS_LABELS[order.cashStatus]}
					</p>
				</div>
			</div>

			<div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
				<div className="space-y-5">
					<section className="space-y-3">
						<h2 className="font-semibold">Productos</h2>
						<div className="space-y-3">
							{order.items.map((item) => (
								<article
									key={item.id}
									className="flex items-start justify-between gap-3 rounded-lg border p-3"
								>
									<div className="flex min-w-0 items-start gap-3">
										{item.imageUrl ? (
											<Image
												src={item.imageUrl}
												alt={item.productTitle}
												width={56}
												height={56}
												className="size-14 shrink-0 rounded-md object-cover"
											/>
										) : (
											<div className="bg-default-100 size-14 shrink-0 rounded-md" />
										)}
										<div className="min-w-0">
											<Link
												href={`/product/${item.productId}`}
												className="block truncate font-medium hover:underline"
											>
												{item.productTitle}
											</Link>
											<p className="text-muted-foreground text-xs">
												{item.optionLabels.length > 0
													? `${item.optionLabels.join(" · ")} · `
													: ""}
												{item.quantity} × {formatCup(item.unitPriceCents)}
											</p>
										</div>
									</div>
									<span className="shrink-0 text-sm font-medium">
										{formatCup(item.lineGrossCents)}
									</span>
								</article>
							))}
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
							<div className="sm:col-span-2">
								<dt className="text-muted-foreground">Dirección</dt>
								<dd>{order.deliveryAddress}</dd>
							</div>
							{order.recipientPhone ? (
								<div>
									<dt className="text-muted-foreground">Teléfono</dt>
									<dd>{order.recipientPhone}</dd>
								</div>
							) : null}
							{order.deliveryNotes ? (
								<div className="sm:col-span-2">
									<dt className="text-muted-foreground">Notas</dt>
									<dd>{order.deliveryNotes}</dd>
								</div>
							) : null}
						</dl>
					</section>

					<section className="space-y-2">
						<h2 className="font-semibold">Historial</h2>
						<ol className="space-y-2 text-sm">
							{order.history.map((entry) => (
								<li key={entry.id} className="flex gap-3">
									<span className="text-muted-foreground w-40 shrink-0 text-xs">
										{formatDate(entry.createdAt)}
									</span>
									<span>{ORDER_STATUS_LABELS[entry.status]}</span>
								</li>
							))}
						</ol>
					</section>
				</div>

				<aside className="space-y-3 rounded-lg border p-4">
					<h2 className="font-semibold">Resumen</h2>
					<div className="space-y-2 text-sm">
						<div className="flex justify-between">
							<span>Subtotal</span>
							<span>{formatCup(order.subtotalCents)}</span>
						</div>
						<div className="flex justify-between">
							<span>Entrega</span>
							<span>{formatCup(order.deliveryFeeCents)}</span>
						</div>
						<div className="flex justify-between border-t pt-2 text-base font-semibold">
							<span>Total</span>
							<span>{formatCup(order.totalCents)}</span>
						</div>
					</div>
					<p className="text-muted-foreground text-xs">
						Pago en efectivo al recibir. El repartidor confirma la cobranza.
					</p>
					{order.cashCollection ? (
						<p className="text-xs">
							Cobrado el {formatDate(order.cashCollection.collectedAt)}.
						</p>
					) : null}
				</aside>
			</div>
		</div>
	);
}
