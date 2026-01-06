"use client";

import { solicitudColaborador } from "@/db/schema";
import { ColumnDef } from "@tanstack/react-table";
import { InferSelectModel } from "drizzle-orm";
import { formatDistance, subDays } from "date-fns";
import { es } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";
import { aceptarSolicitud, rechazarSolicitud } from "./actions";

export const columns: ColumnDef<
  InferSelectModel<typeof solicitudColaborador>
>[] = [
  {
    accessorKey: "createdAt",
    header: "Fecha",
    cell: ({ row }) =>
      formatDistance(subDays(new Date(), 3), new Date(), {
        addSuffix: true,
        locale: es,
      }),
  },
  {
    accessorKey: "name",
    header: "Nombre",
  },
  {
    accessorKey: "message",
    header: "Mensaje",
  },
  {
    id: "acciones",
    header: "Acciones",
    cell: ({ row }) => {
      return (<div className="flex gap-1">
        <Button variant="outline" size='icon' onClick={async () => await aceptarSolicitud(row.original.id)}>
          <X className="w-4 h-4" />
        </Button>
        <Button variant="outline" size='icon' onClick={async () => await rechazarSolicitud(row.original.id)}>
          <Check className="w-4 h-4" />
        </Button></div>
      );
    },
  },
];
