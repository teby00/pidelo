"use client";

import type { CategorySummary, ProductDetail } from "@repo/application";
import { fromCents, kgToGrams, toCents } from "@repo/domain";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Textarea } from "@repo/ui/components/textarea";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateProductAction } from "../actions";

type VariantDraft = {
	id: string;
	sku: string;
	price: string;
	weightKg: string;
};

export function EditProductForm({
	organizationId,
	product,
	categories,
}: {
	organizationId: string;
	product: ProductDetail;
	categories: CategorySummary[];
}) {
	const router = useRouter();
	const [title, setTitle] = useState(product.title);
	const [description, setDescription] = useState(product.description);
	const [categoryId, setCategoryId] = useState(product.categoryId);
	const [price, setPrice] = useState(String(fromCents(product.priceCents)));
	const [variants, setVariants] = useState<VariantDraft[]>(
		product.variants.map((variant) => ({
			id: variant.id,
			sku: variant.sku,
			price: String(fromCents(variant.priceCents)),
			weightKg: String(variant.weightGrams / 1000),
		})),
	);
	const [error, setError] = useState<string | null>(null);
	const [pending, setPending] = useState(false);

	const updateVariantDraft = (
		id: string,
		field: "price" | "weightKg",
		value: string,
	) => {
		setVariants((current) =>
			current.map((variant) =>
				variant.id === id ? { ...variant, [field]: value } : variant,
			),
		);
	};

	const onSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setError(null);
		setPending(true);

		const result = await updateProductAction(organizationId, product.id, {
			title,
			description,
			categoryId,
			priceCents: toCents(Number(price)),
			variants: variants.map((variant) => ({
				id: variant.id,
				priceCents: toCents(Number(variant.price)),
				weightGrams: kgToGrams(Number(variant.weightKg)),
			})),
		});

		setPending(false);

		if (result.error) {
			setError(result.error);
			return;
		}

		router.refresh();
	};

	return (
		<form onSubmit={onSubmit} className="max-w-xl space-y-4">
			<div className="space-y-2">
				<Label htmlFor="title">Título</Label>
				<Input
					id="title"
					value={title}
					maxLength={30}
					onChange={(event) => setTitle(event.target.value)}
				/>
			</div>

			<div className="space-y-2">
				<Label htmlFor="description">Descripción</Label>
				<Textarea
					id="description"
					value={description}
					onChange={(event) => setDescription(event.target.value)}
				/>
			</div>

			<div className="space-y-2">
				<Label htmlFor="category">Categoría</Label>
				<select
					id="category"
					className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
					value={categoryId}
					onChange={(event) => setCategoryId(event.target.value)}
				>
					{categories.map((category) => (
						<option key={category.id} value={category.id}>
							{category.title}
						</option>
					))}
				</select>
			</div>

			<div className="space-y-2">
				<Label htmlFor="price">Precio base (CUP)</Label>
				<Input
					id="price"
					type="number"
					step="0.01"
					min="0"
					value={price}
					onChange={(event) => setPrice(event.target.value)}
				/>
			</div>

			{variants.length > 0 && (
				<div className="space-y-3 rounded-lg border p-4">
					<h2 className="text-sm font-semibold">Variantes</h2>
					{variants.map((variant) => (
						<div
							key={variant.id}
							className="grid grid-cols-[1fr_120px_120px] items-end gap-2"
						>
							<span className="truncate text-sm text-muted-foreground">
								{variant.sku}
							</span>
							<div className="space-y-1">
								<Label htmlFor={`price-${variant.id}`}>Precio</Label>
								<Input
									id={`price-${variant.id}`}
									type="number"
									step="0.01"
									min="0"
									value={variant.price}
									onChange={(event) =>
										updateVariantDraft(variant.id, "price", event.target.value)
									}
								/>
							</div>
							<div className="space-y-1">
								<Label htmlFor={`weight-${variant.id}`}>Peso (kg)</Label>
								<Input
									id={`weight-${variant.id}`}
									type="number"
									step="0.001"
									min="0"
									value={variant.weightKg}
									onChange={(event) =>
										updateVariantDraft(
											variant.id,
											"weightKg",
											event.target.value,
										)
									}
								/>
							</div>
						</div>
					))}
				</div>
			)}

			{error && (
				<p className="text-sm text-destructive" role="alert">
					{error}
				</p>
			)}

			<Button type="submit" disabled={pending}>
				{pending ? "Guardando..." : "Guardar cambios"}
			</Button>
		</form>
	);
}
