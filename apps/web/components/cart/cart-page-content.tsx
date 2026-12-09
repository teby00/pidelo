"use client";

import { Button, Typography } from "@heroui/react";
import type { CartItemView, CartView } from "@repo/application";
import { formatMoney } from "@repo/domain";
import { Loader2, ShoppingBasket, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
	removeCartItemAction,
	updateCartItemAction,
} from "@/app/(site)/cart/actions";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

type CartGroup = {
	organizationId: string;
	organizationName: string;
	items: CartItemView[];
	subtotalCents: number;
};

function groupByBusiness(cart: CartView): CartGroup[] {
	const groups = new Map<string, CartGroup>();

	for (const item of cart.items) {
		const group = groups.get(item.organizationId) ?? {
			organizationId: item.organizationId,
			organizationName: item.organizationName || "Negocio de Pídelo",
			items: [],
			subtotalCents: 0,
		};

		group.items.push(item);
		group.subtotalCents += item.unitPriceCents * item.quantity;
		groups.set(item.organizationId, group);
	}

	return [...groups.values()];
}

export function CartPageContent({ initialCart }: { initialCart: CartView }) {
	const [cart, setCart] = useState(initialCart);
	const [error, setError] = useState<string | null>(null);
	const [pending, startTransition] = useTransition();

	const groups = useMemo(() => groupByBusiness(cart), [cart]);

	const changeQuantity = (itemId: string, quantity: number) => {
		startTransition(async () => {
			const result = await updateCartItemAction(itemId, quantity);

			if (result.ok) {
				setCart(result.cart);
				setError(null);
			} else {
				setError(result.error);
			}
		});
	};

	const removeItem = (itemId: string) => {
		startTransition(async () => {
			const result = await removeCartItemAction(itemId);

			if (result.ok) {
				setCart(result.cart);
				setError(null);
			} else {
				setError(result.error);
			}
		});
	};

	if (cart.items.length === 0) {
		return (
			<div className="mx-auto max-w-xl space-y-4 px-4 py-16 text-center">
				<ShoppingBasket className="mx-auto size-10" />
				<h1 className="text-xl font-semibold">Tu carrito está vacío</h1>
				<p className="text-muted-foreground text-sm">
					Explora el catálogo y agrega productos de tus negocios favoritos.
				</p>
				<Link href="/products">
					<Button>Ir al catálogo</Button>
				</Link>
			</div>
		);
	}

	return (
		<div className="space-y-6 px-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-2xl font-semibold">Tu carrito</h1>
					<p className="text-muted-foreground text-sm">
						Revisa cantidades y existencias antes de confirmar.
					</p>
				</div>
				<Link href="/products" className="text-sm underline underline-offset-4">
					Seguir comprando
				</Link>
			</div>

			{error ? (
				<p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
					{error}
				</p>
			) : null}

			<div className="space-y-6">
				{groups.map((group) => (
					<section key={group.organizationId} className="space-y-3">
						<div className="flex items-center justify-between gap-3 border-b pb-2">
							<h2 className="font-semibold">{group.organizationName}</h2>
							<span className="text-sm font-medium">
								{formatCup(group.subtotalCents)}
							</span>
						</div>

						<div className="space-y-4">
							{group.items.map((item) => {
								const lineTotal = item.unitPriceCents * item.quantity;
								const stockWarning = item.quantity > item.availableStock;

								return (
									<article
										key={item.id}
										className="flex flex-wrap items-start justify-between gap-4"
									>
										<div className="flex min-w-0 items-start gap-3">
											{item.imageUrl ? (
												<Image
													src={item.imageUrl}
													width={72}
													height={72}
													alt={item.productTitle}
													className="size-18 shrink-0 rounded-md object-cover"
												/>
											) : (
												<div className="bg-default-100 size-18 shrink-0 rounded-md" />
											)}
											<div className="min-w-0 space-y-1">
												<Link
													href={`/product/${item.productId}`}
													className="block truncate font-medium hover:underline"
												>
													{item.productTitle}
												</Link>
												{item.optionLabels.length > 0 ? (
													<Typography.Paragraph
														color="muted"
														size="xs"
														className="truncate"
													>
														{item.optionLabels.join(" · ")}
													</Typography.Paragraph>
												) : null}
												<Typography.Paragraph color="muted" size="xs">
													SKU {item.variantSku} ·{" "}
													{formatCup(item.unitPriceCents)} c/u
												</Typography.Paragraph>
												{stockWarning ? (
													<Typography.Paragraph
														size="xs"
														className="text-danger"
														role="alert"
													>
														Solo quedan {item.availableStock} unidades.
													</Typography.Paragraph>
												) : null}
											</div>
										</div>

										<div className="flex items-center gap-4">
											<div className="flex items-center gap-1">
												<Button
													size="sm"
													variant="tertiary"
													isIconOnly
													aria-label="Quitar una unidad"
													isDisabled={pending}
													onClick={() =>
														changeQuantity(item.id, item.quantity - 1)
													}
												>
													−
												</Button>
												<span className="w-6 text-center text-sm">
													{item.quantity}
												</span>
												<Button
													size="sm"
													variant="tertiary"
													isIconOnly
													aria-label="Agregar una unidad"
													isDisabled={
														pending || item.quantity >= item.availableStock
													}
													onClick={() =>
														changeQuantity(item.id, item.quantity + 1)
													}
												>
													+
												</Button>
												<Button
													size="sm"
													variant="tertiary"
													isIconOnly
													aria-label="Eliminar del carrito"
													isDisabled={pending}
													onClick={() => removeItem(item.id)}
												>
													<Trash2 className="size-4" />
												</Button>
											</div>
											<span className="w-24 text-right text-sm font-medium">
												{formatCup(lineTotal)}
											</span>
										</div>
									</article>
								);
							})}
						</div>
					</section>
				))}
			</div>

			<div className="ml-auto max-w-sm space-y-3 rounded-lg border p-4">
				<div className="flex items-center justify-between text-sm">
					<span>Subtotal</span>
					<span className="font-semibold">{formatCup(cart.subtotalCents)}</span>
				</div>
				<div className="text-muted-foreground flex items-center justify-between text-xs">
					<span>Peso de productos</span>
					<span>
						{(cart.totalWeightGrams / 1000).toLocaleString("es-CU", {
							maximumFractionDigits: 2,
						})}{" "}
						kg
					</span>
				</div>
				<p className="text-muted-foreground text-xs">
					La tarifa de entrega se calcula al confirmar el pedido.
				</p>
				<Link href="/checkout" className="block">
					<Button className="w-full" isDisabled={pending}>
						{pending ? <Loader2 className="size-4 animate-spin" /> : null}
						Finalizar compra
					</Button>
				</Link>
				<p className="text-muted-foreground text-center text-xs">
					Pago contra entrega en efectivo (CUP).
				</p>
			</div>
		</div>
	);
}
