"use client";

import { Switch } from "@heroui/react";
import type { ColumnDef } from "@tanstack/react-table";
import type { InferSelectModel } from "drizzle-orm";
import Image from "next/image";
import type { bannerHome } from "@/db/schema";
import { toggleActiveBannerHome } from "./actions";

type SelectBannerHome = InferSelectModel<typeof bannerHome>;

type ColumnBannerHome = Pick<
  SelectBannerHome,
  "id" | "active" | "title" | "description"
> & {
  image: string;
};

const handleActive = async (id: string, value: boolean) => {
  await toggleActiveBannerHome(id, value);
};

export const columns: ColumnDef<ColumnBannerHome>[] = [
  {
    accessorKey: "image",
    header: "Imagen",
    cell: ({ row }) => (
      <Image
        src={row.original.image}
        alt={row.original.title || "Imagen del producto"}
        width={120}
        height={20}
        className="rounded-xl aspect-video object-cover"
      />
    ),
  },
  {
    accessorKey: "title",
    header: "Título",
  },
  {
    accessorKey: "description",
    header: "Descripción",
  },

  {
    accessorKey: "active",
    header: "Activo",
    cell: ({ row }) => {
      return (
        <Switch
          isSelected={row.original.active}
          onChange={(value) => handleActive(row.original.id, value)}
          className="border rounded-2xl bg-accent"
        >
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
        </Switch>
      );
    },
  },

  /*   {
    id: "acciones",
    header: "Acciones",
    cell: ({ row }) => {
      return (
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="icon"
            onClick={async () => await aceptarSolicitud(row.original.id)}
          >
            <X className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={async () => await rechazarSolicitud(row.original.id)}
          >
            <Check className="w-4 h-4" />
          </Button>
        </div>
      );
    },
  }, */
];
