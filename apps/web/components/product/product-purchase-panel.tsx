"use client";

import { Button } from "@heroui/react";
import type { StorefrontOption, StorefrontVariant } from "@repo/application";
import { formatMoney } from "@repo/domain";
import { Loader2, ShoppingBasket } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { addToCartAction } from "@/app/(site)/cart/actions";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

function variantMatches(
	variant: StorefrontVariant,
	selection: Record<string, string>,
): boolean {
	const byOption = new Map(
		variant.optionValues.map((entry) => [
			entry.option.toLowerCase(),
			entry.value,
		]),
	);

	return Object.entries(selection).every(
		([option, value]) => !value || byOption.get(option.toLowerCase()) === value,
	);
}

export function ProductPurchasePanel({
	basePriceCents,
	options,
	variants,
}: {
	basePriceCents: number;
	options: StorefrontOption[];
	variants: StorefrontVariant[];
}) {
	const initialVariant =
		variants.find((variant) => variant.availableStock > 0) ?? variants[0];

	const [selection, setSelection] = useState<Record<string, string>>(() => {
		const initial: Record<string, string> = {};
		for (const entry of initialVariant?.optionValues ?? []) {
			initial[entry.option.toLowerCase()] = entry.value;
		}
		return initial;
	});
	const [message, setMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [pending, startTransition] = useTransition();

	const selectedVariant = useMemo(() => {
		return (
			variants.find((variant) => variantMatches(variant, selection)) ??
			initialVariant
		);
	}, [variants, selection, initialVariant]);

	const isValueAvailable = (optionName: string, value: string) => {
		const candidateSelection = {
			...selection,
			[optionName.toLowerCase()]: value,
		};
		return variants.some(
			(variant) =>
				variant.availableStock > 0 &&
				variantMatches(variant, candidateSelection),
		);
	};

	const canAdd =
		Boolean(selectedVariant) && (selectedVariant?.availableStock ?? 0) > 0;

	const add = () => {
		if (!selectedVariant) return;

		startTransition(async () => {
			const result = await addToCartAction(selectedVariant.id, 1);
			if (result.ok) {
				setError(null);
				setMessage("Producto agregado al carrito.");
				window.dispatchEvent(new Event("cart:updated"));
			} else {
				setMessage(null);
				setError(result.error);
			}
		});
	};

	const price = selectedVariant?.priceCents ?? basePriceCents;

	return (
		<div className="flex flex-col gap-4">
			<p className="text-2xl font-semibold tracking-tight">
				{formatCup(price)}
			</p>
			<p
				className={
					canAdd ? "text-muted-foreground text-sm" : "text-danger text-sm"
				}
			>
				{selectedVariant
					? canAdd
						? `${selectedVariant.availableStock} unidades disponibles`
						: "Variante agotada"
					: "Este producto no tiene variantes disponibles"}
			</p>

			{options.map((option) => (
				<div key={option.id} className="flex flex-col gap-2">
					<span className="text-sm font-medium">{option.name}</span>
					<div className="flex flex-wrap gap-2">
						{option.values.map((value) => {
							const active =
								selection[option.name.toLowerCase()] === value.value;
							const available = isValueAvailable(option.name, value.value);

							return (
								<button
									key={value.id}
									type="button"
									onClick={() =>
										setSelection((current) => ({
											...current,
											[option.name.toLowerCase()]: value.value,
										}))
									}
									disabled={!available}
									aria-pressed={active}
									className={[
										"rounded-full border px-3 py-1 text-sm transition-colors",
										active
											? "border-foreground bg-foreground text-background"
											: "hover:border-foreground/60",
										available ? "" : "cursor-not-allowed opacity-40",
									].join(" ")}
								>
									{value.value}
								</button>
							);
						})}
					</div>
				</div>
			))}

			<Button
				onClick={add}
				isDisabled={!canAdd || pending}
				className="w-full sm:w-auto"
			>
				{pending ? (
					<Loader2 className="size-4 animate-spin" />
				) : (
					<ShoppingBasket className="size-4" />
				)}
				Agregar al carrito
			</Button>

			{message ? <p className="text-success text-sm">{message}</p> : null}
			{error ? (
				<p className="text-danger text-sm" role="alert">
					{error}{" "}
					{error.startsWith("Inicia sesión") ? (
						<Link href="/login" className="underline underline-offset-4">
							Iniciar sesión
						</Link>
					) : null}
				</p>
			) : null}
		</div>
	);
}
