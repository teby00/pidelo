"use client";

import type { solicitudColaborador } from "@repo/db";
import type { ColumnDef } from "@tanstack/react-table";
import { formatDistance, subDays } from "date-fns";
import { es } from "date-fns/locale";
import type { InferSelectModel } from "drizzle-orm";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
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
	},
];
