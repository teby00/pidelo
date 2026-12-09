"use client";

import type { VariantListItem } from "@repo/application";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Textarea } from "@repo/ui/components/textarea";
import { CirclePlus, Trash2 } from "lucide-react";
import { useState } from "react";

export type RequestLineDraft = {
	variantId: string;
	quantity: number;
};

export function RequestLinesEditor({
	variants,
	submitLabel,
	pending,
	error,
	onSubmit,
}: {
	variants: VariantListItem[];
	submitLabel: string;
	pending: boolean;
	error: string | null;
	onSubmit: (lines: RequestLineDraft[], notes: string) => void;
}) {
	const [lines, setLines] = useState<RequestLineDraft[]>(
		variants[0] ? [{ variantId: variants[0].variantId, quantity: 1 }] : [],
	);
	const [notes, setNotes] = useState("");

	const updateLine = (index: number, patch: Partial<RequestLineDraft>) => {
		setLines((current) =>
			current.map((line, lineIndex) =>
				lineIndex === index ? { ...line, ...patch } : line,
			),
		);
	};

	if (variants.length === 0) {
		return (
			<p className="rounded-md border p-6 text-sm text-muted-foreground">
				No tienes variantes de producto creadas. Crea un producto con variantes
				antes de solicitar movimientos de inventario.
			</p>
		);
	}

	return (
		<div className="space-y-4">
			<div className="space-y-3">
				{lines.map((line, index) => {
					const variant = variants.find(
						(item) => item.variantId === line.variantId,
					);

					return (
						<div
							key={`${line.variantId}-${index}`}
							className="grid grid-cols-[1fr_120px_40px] items-end gap-2"
						>
							<div className="space-y-1">
								<Label htmlFor={`variant-${index}`}>Producto / variante</Label>
								<select
									id={`variant-${index}`}
									className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
									value={line.variantId}
									onChange={(event) =>
										updateLine(index, { variantId: event.target.value })
									}
								>
									{variants.map((item) => (
										<option key={item.variantId} value={item.variantId}>
											{item.productTitle} — {item.sku} ({item.availableStock}{" "}
											disponibles)
										</option>
									))}
								</select>
							</div>
							<div className="space-y-1">
								<Label htmlFor={`quantity-${index}`}>Cantidad</Label>
								<Input
									id={`quantity-${index}`}
									type="number"
									min={1}
									step={1}
									value={line.quantity}
									onChange={(event) =>
										updateLine(index, {
											quantity: Math.max(1, Number(event.target.value) || 1),
										})
									}
								/>
							</div>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								aria-label="Quitar línea"
								disabled={lines.length === 1}
								onClick={() =>
									setLines((current) =>
										current.filter((_, lineIndex) => lineIndex !== index),
									)
								}
							>
								<Trash2 />
							</Button>
							{variant ? (
								<span className="sr-only">
									Peso unitario {variant.weightGrams} gramos
								</span>
							) : null}
						</div>
					);
				})}
			</div>

			<Button
				type="button"
				variant="outline"
				onClick={() =>
					setLines((current) => [
						...current,
						{ variantId: variants[0]?.variantId ?? "", quantity: 1 },
					])
				}
			>
				<CirclePlus /> Añadir producto
			</Button>

			<div className="space-y-1">
				<Label htmlFor="notes">Notas para el almacén</Label>
				<Textarea
					id="notes"
					value={notes}
					maxLength={1000}
					placeholder="Detalles de la mercancía, estado, horario de entrega..."
					onChange={(event) => setNotes(event.target.value)}
				/>
			</div>

			{error && (
				<p className="text-sm text-destructive" role="alert">
					{error}
				</p>
			)}

			<Button
				type="button"
				disabled={pending || lines.length === 0}
				onClick={() => onSubmit(lines, notes)}
			>
				{pending ? "Enviando..." : submitLabel}
			</Button>
		</div>
	);
}
