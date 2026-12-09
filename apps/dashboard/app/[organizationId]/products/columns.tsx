"use client";

import type { ProductListItem } from "@repo/application";
import { formatMoney, money } from "@repo/domain";
import { Badge } from "@repo/ui/components/badge";
import type { ColumnDef } from "@tanstack/react-table";
import { ImageOffIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { DeleteProductButton } from "./delete-product-button";

export function getProductColumns(
	organizationId: string,
): ColumnDef<ProductListItem>[] {
	return [
		{
			accessorKey: "imageUrl",
			header: "",
			size: 50,
			cell: ({ row }) =>
				row.original.imageUrl ? (
					<Image
						src={row.original.imageUrl}
						alt={`Imagen de ${row.original.title}`}
						width={50}
						height={50}
						className="rounded-md aspect-square object-cover"
					/>
				) : (
					<div className="w-[50px] h-[50px] bg-muted rounded-md border flex items-center justify-center">
						<ImageOffIcon className="size-4 text-muted-foreground" />
					</div>
				),
		},
		{
			accessorKey: "title",
			header: "Producto",
			cell: ({ row }) => (
				<div className="space-y-1">
					<Link
						href={`/${organizationId}/products/${row.original.id}`}
						className="font-medium hover:underline"
					>
						{row.original.title}
					</Link>
					<div className="flex gap-1">
						{row.original.deletedAt ? (
							<Badge variant="secondary">Eliminado</Badge>
						) : row.original.availableStock > 0 ? (
							<Badge>Vendible</Badge>
						) : (
							<Badge variant="outline">Sin inventario aprobado</Badge>
						)}
					</div>
				</div>
			),
		},
		{
			accessorKey: "priceCents",
			header: "Precio base",
			cell: ({ row }) => formatMoney(money(row.original.priceCents)),
		},
		{
			header: "Inventario",
			cell: ({ row }) => (
				<span>
					{row.original.availableStock} disponibles ·{" "}
					{row.original.variantsCount} variantes
				</span>
			),
		},
		{
			accessorKey: "categoryTitle",
			header: "Categoría",
			cell: ({ row }) => row.original.categoryTitle ?? "—",
		},
		{
			id: "actions",
			header: "",
			cell: ({ row }) =>
				row.original.deletedAt ? null : (
					<DeleteProductButton
						organizationId={organizationId}
						productId={row.original.id}
					/>
				),
		},
	];
}
