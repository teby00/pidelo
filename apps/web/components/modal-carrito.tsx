"use client";

import { Button, Drawer, Typography } from "@heroui/react";
import type { CartView } from "@repo/application";
import { formatMoney } from "@repo/domain";
import { Loader2, ShoppingCart, Trash2 } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState, useTransition } from "react";
import {
	getCartAction,
	removeCartItemAction,
	updateCartItemAction,
} from "@/app/(site)/cart/actions";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

export function ModalCarrito() {
	const [cart, setCart] = useState<CartView | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [pending, startTransition] = useTransition();

	const refresh = useCallback(() => {
		startTransition(async () => {
			const result = await getCartAction();
			if (result.ok) {
				setCart(result.cart);
				setError(null);
			} else {
				setCart(null);
				setError(result.error);
			}
		});
	}, []);

	useEffect(() => {
		const handler = () => refresh();
		window.addEventListener("cart:updated", handler);
		refresh();
		return () => window.removeEventListener("cart:updated", handler);
	}, [refresh]);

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

	const itemCount =
		cart?.items.reduce((total, item) => total + item.quantity, 0) ?? 0;

	return (
		<Drawer>
			<Button
				isIconOnly
				variant="tertiary"
				aria-label="Abrir carrito"
				onClick={refresh}
				className="relative"
			>
				<ShoppingCart />
				{itemCount > 0 && (
					<span className="bg-accent text-accent-foreground absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full text-[10px] font-semibold">
						{itemCount > 99 ? "99+" : itemCount}
					</span>
				)}
			</Button>
			<Drawer.Backdrop>
				<Drawer.Content placement="right">
					<Drawer.Dialog>
						<Drawer.CloseTrigger />
						<Drawer.Header>
							<Drawer.Heading>Tu carrito</Drawer.Heading>
						</Drawer.Header>
						<Drawer.Body>
							{pending && !cart ? (
								<div className="text-muted-foreground flex items-center gap-2 text-sm">
									<Loader2 className="size-4 animate-spin" /> Cargando carrito…
								</div>
							) : null}

							{error ? (
								<p className="text-danger mb-3 text-sm" role="alert">
									{error}
								</p>
							) : null}

							{!pending && !error && cart && cart.items.length === 0 ? (
								<div className="text-muted-foreground py-10 text-center text-sm">
									Tu carrito está vacío. Explora el catálogo y agrega productos.
								</div>
							) : null}

							<div className="flex flex-col gap-4">
								{cart?.items.map((item) => (
									<div
										key={item.id}
										className="flex items-start justify-between gap-3 border-b pb-4 last:border-b-0"
									>
										<div className="flex min-w-0 items-center gap-2">
											{item.imageUrl ? (
												<Image
													src={item.imageUrl}
													width={48}
													height={48}
													alt={item.productTitle}
													className="size-12 shrink-0 rounded-md object-cover"
												/>
											) : (
												<div className="bg-default-100 size-12 shrink-0 rounded-md" />
											)}
											<div className="min-w-0">
												<Typography.Paragraph
													size="sm"
													className="truncate font-medium"
												>
													{item.productTitle}
												</Typography.Paragraph>
												<Typography.Paragraph
													color="muted"
													size="xs"
													className="truncate"
												>
													{item.organizationName}
												</Typography.Paragraph>
												{item.optionLabels.length > 0 && (
													<Typography.Paragraph
														color="muted"
														size="xs"
														className="truncate"
													>
														{item.optionLabels.join(" · ")}
													</Typography.Paragraph>
												)}
												<Typography.Paragraph color="muted" size="xs">
													{formatCup(item.unitPriceCents)} c/u
												</Typography.Paragraph>
												{item.quantity > item.availableStock ? (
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
										<div className="flex shrink-0 flex-col items-end gap-2">
											<span className="text-sm font-medium">
												{formatCup(item.unitPriceCents * item.quantity)}
											</span>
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
										</div>
									</div>
								))}
							</div>
						</Drawer.Body>
						<Drawer.Footer className="flex flex-col gap-3">
							<div className="flex w-full items-center justify-between text-sm">
								<span>Subtotal</span>
								<span className="font-semibold">
									{formatCup(cart?.subtotalCents ?? 0)}
								</span>
							</div>
							{cart && cart.items.length > 0 ? (
								<Typography.Paragraph
									color="muted"
									size="xs"
									className="w-full"
								>
									Peso total de productos:{" "}
									{(cart.totalWeightGrams / 1000).toLocaleString("es-CU", {
										maximumFractionDigits: 2,
									})}{" "}
									kg. La tarifa de entrega se calcula al confirmar el pedido.
								</Typography.Paragraph>
							) : null}
							<Button
								className="w-full"
								isDisabled={!cart || cart.items.length === 0}
								onClick={() => {
									window.location.href = "/cart";
								}}
							>
								Continuar con la compra
							</Button>
						</Drawer.Footer>
					</Drawer.Dialog>
				</Drawer.Content>
			</Drawer.Backdrop>
		</Drawer>
	);
}
