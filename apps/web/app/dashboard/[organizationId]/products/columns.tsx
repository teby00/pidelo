"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { InferSelectModel } from "drizzle-orm";
import type { products } from "@/db/schema";
import Image from "next/image";
import { ImageOffIcon } from "lucide-react";

type Product = InferSelectModel<typeof products>;
type ProductColumns = Pick<Product, "id" | "title"> & {
  stock: number;
  variantsCount: number;
  image: string;
};

export const columns: ColumnDef<ProductColumns>[] = [
  {
    accessorKey: "image",
    header: "",
    size: 50,
    cell: ({ row }) => {
      return row.original.image ? (
        <Image
          src={row.original.image}
          alt={`Imagen de ${row.original.title}`}
          width={50}
          height={50}
          className="rounded-md aspect-square object-cover"
        />
      ) : (
        <div className="w-[50px] h-[50px] bg-muted rounded-md border flex items-center justify-center">
          <ImageOffIcon className="size-4 text-muted-foreground" />
        </div>
      );
    },
  },
  {
    accessorKey: "title",
    header: "Producto",
  },
  {
    header: "Inventario",
    cell: ({ row }) => {
      return (
        <div>
          {row.original.stock} en inventario con {row.original.variantsCount}{" "}
          variantes
        </div>
      );
    },
  },
  {
    accessorKey: "category",
    header: "Categoría",
  },
];
