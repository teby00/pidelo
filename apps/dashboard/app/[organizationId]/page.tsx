import { requireBusinessAccess } from "@repo/auth/permissions";
import { BUSINESS_ROLE_LABELS } from "@repo/domain";
import { Button } from "@repo/ui/components/button";
import {
	ArrowDownToLine,
	ArrowUpFromLine,
	Package,
	Warehouse,
} from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";

const shortcuts = [
	{
		suffix: "products",
		title: "Productos",
		description: "Crea y edita tu catálogo. El inventario lo aprueba Pídelo.",
		icon: Package,
	},
	{
		suffix: "inventory",
		title: "Inventario",
		description:
			"Consulta las existencias aprobadas y atribuidas a tu negocio.",
		icon: Warehouse,
	},
	{
		suffix: "intake-requests",
		title: "Ingresos",
		description: "Solicita llevar mercancía al almacén central.",
		icon: ArrowDownToLine,
	},
	{
		suffix: "withdrawal-requests",
		title: "Retiros",
		description: "Solicita recuperar mercancía del almacén central.",
		icon: ArrowUpFromLine,
	},
];

export default async function Dashboard(props: {
	params: Promise<{ organizationId: string }>;
}) {
	const { organizationId } = await props.params;
	const { role } = await requireBusinessAccess(await headers(), organizationId);

	return (
		<div className="p-8 space-y-6">
			<div className="space-y-1">
				<h1 className="text-xl font-bold">Panel del negocio</h1>
				<p className="text-sm text-muted-foreground">
					Estás operando como {BUSINESS_ROLE_LABELS[role]}.
				</p>
			</div>

			<div className="grid gap-4 sm:grid-cols-2">
				{shortcuts.map((shortcut) => (
					<div
						key={shortcut.suffix}
						className="space-y-3 rounded-lg border p-5"
					>
						<div className="flex items-center gap-2">
							<shortcut.icon className="size-5 text-muted-foreground" />
							<h2 className="font-semibold">{shortcut.title}</h2>
						</div>
						<p className="text-sm text-muted-foreground">
							{shortcut.description}
						</p>
						<Link href={`/${organizationId}/${shortcut.suffix}`}>
							<Button variant="outline" size="sm">
								Abrir
							</Button>
						</Link>
					</div>
				))}
			</div>

			{role === "employee" && (
				<p className="rounded-md border p-4 text-sm text-muted-foreground">
					Como empleado puedes gestionar catálogo y solicitar movimientos de
					inventario, pero solo el propietario puede administrar usuarios y la
					configuración de la organización.
				</p>
			)}
		</div>
	);
}
