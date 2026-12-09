"use client";

import { Button, Input, Label, TextArea, TextField } from "@heroui/react";
import type { CartView, DeliveryZoneView } from "@repo/application";
import { formatMoney, resolveDeliveryRate } from "@repo/domain";
import { Loader2, ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { createOrderAction } from "@/app/(site)/checkout/actions";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

export function CheckoutForm({
	cart,
	zones,
	defaultName,
	defaultPhone,
}: {
	cart: CartView;
	zones: DeliveryZoneView[];
	defaultName: string;
	defaultPhone: string;
}) {
	const router = useRouter();
	const [zoneId, setZoneId] = useState(zones[0]?.id ?? "");
	const [address, setAddress] = useState("");
	const [recipientName, setRecipientName] = useState(defaultName);
	const [recipientPhone, setRecipientPhone] = useState(defaultPhone);
	const [notes, setNotes] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [pending, startTransition] = useTransition();

	const zone = zones.find((item) => item.id === zoneId) ?? zones[0];

	const rate = useMemo(() => {
		if (!zone) return null;
		return resolveDeliveryRate(
			zone.rates.filter((item) => item.active),
			cart.totalWeightGrams,
		);
	}, [zone, cart.totalWeightGrams]);

	const deliveryFeeCents = rate?.feeCents ?? 0;
	const totalCents = cart.subtotalCents + deliveryFeeCents;

	const submit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);

		if (!zone) {
			setError("Selecciona una zona de entrega.");
			return;
		}

		if (!rate) {
			setError(
				"No hay una tarifa configurada para el peso de tu compra en esa zona.",
			);
			return;
		}

		startTransition(async () => {
			const result = await createOrderAction({
				zoneId: zone.id,
				address,
				recipientName,
				recipientPhone,
				notes,
			});

			if (!result.ok) {
				setError(result.error);
				return;
			}

			router.push(`/orders/${result.orderId}`);
		});
	};

	return (
		<form
			onSubmit={submit}
			className="grid gap-6 px-4 lg:grid-cols-[1fr_360px] lg:items-start"
		>
			<div className="space-y-6">
				<div className="space-y-1">
					<h1 className="text-2xl font-semibold">Finalizar compra</h1>
					<p className="text-muted-foreground text-sm">
						Confirma tus datos de entrega. El pago es en efectivo al recibir.
					</p>
				</div>

				<section className="space-y-3">
					<h2 className="font-semibold">Zona de entrega</h2>
					<div className="grid gap-2 sm:grid-cols-2">
						{zones.map((item) => {
							const itemRate = resolveDeliveryRate(
								item.rates.filter((candidate) => candidate.active),
								cart.totalWeightGrams,
							);

							return (
								<label
									key={item.id}
									className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 text-sm transition-colors ${
										zoneId === item.id
											? "border-foreground bg-default-100"
											: "hover:border-foreground/40"
									}`}
								>
									<span className="flex items-center gap-2">
										<input
											type="radio"
											name="zone"
											value={item.id}
											checked={zoneId === item.id}
											onChange={() => setZoneId(item.id)}
										/>
										<span className="font-medium">{item.name}</span>
									</span>
									<span className="text-muted-foreground">
										{itemRate ? formatCup(itemRate.feeCents) : "Sin tarifa"}
									</span>
								</label>
							);
						})}
					</div>
				</section>

				<section className="space-y-4">
					<h2 className="font-semibold">Datos de entrega</h2>

					<TextField isRequired>
						<Label>Nombre de quien recibe</Label>
						<Input
							value={recipientName}
							onChange={(event) => setRecipientName(event.target.value)}
							placeholder="Nombre y apellidos"
						/>
					</TextField>

					<TextField>
						<Label>Teléfono (opcional)</Label>
						<Input
							value={recipientPhone}
							onChange={(event) => setRecipientPhone(event.target.value)}
							placeholder="Número de contacto"
						/>
					</TextField>

					<TextField isRequired>
						<Label>Dirección completa</Label>
						<TextArea
							value={address}
							onChange={(event) => setAddress(event.target.value)}
							placeholder="Calle, número, entre calles, referencia"
							rows={2}
						/>
					</TextField>

					<TextField>
						<Label>Notas para el repartidor (opcional)</Label>
						<TextArea
							value={notes}
							onChange={(event) => setNotes(event.target.value)}
							placeholder="Piso, color de la fachada, horario preferido..."
							rows={2}
						/>
					</TextField>
				</section>
			</div>

			<aside className="space-y-4 rounded-lg border p-4 lg:sticky lg:top-20">
				<h2 className="flex items-center gap-2 font-semibold">
					<ShoppingBag className="size-4" /> Resumen
				</h2>

				<ul className="space-y-2 text-sm">
					{cart.items.map((item) => (
						<li key={item.id} className="flex justify-between gap-3">
							<span className="min-w-0 truncate">
								{item.quantity} × {item.productTitle}
							</span>
							<span className="shrink-0">
								{formatCup(item.unitPriceCents * item.quantity)}
							</span>
						</li>
					))}
				</ul>

				<div className="space-y-2 border-t pt-3 text-sm">
					<div className="flex justify-between">
						<span>Subtotal</span>
						<span>{formatCup(cart.subtotalCents)}</span>
					</div>
					<div className="flex justify-between">
						<span>Entrega</span>
						<span>{rate ? formatCup(deliveryFeeCents) : "No disponible"}</span>
					</div>
					<div className="flex justify-between text-base font-semibold">
						<span>Total</span>
						<span>{formatCup(totalCents)}</span>
					</div>
					<p className="text-muted-foreground text-xs">
						Peso de productos:{" "}
						{(cart.totalWeightGrams / 1000).toLocaleString("es-CU", {
							maximumFractionDigits: 2,
						})}{" "}
						kg
					</p>
				</div>

				{error ? (
					<p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
						{error}
					</p>
				) : null}

				<Button type="submit" className="w-full" isDisabled={pending || !rate}>
					{pending ? <Loader2 className="size-4 animate-spin" /> : null}
					Confirmar pedido
				</Button>
				<p className="text-muted-foreground text-center text-xs">
					Al confirmar se reserva el inventario de tus productos.
				</p>
			</aside>
		</form>
	);
}
