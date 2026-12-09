import { formatMoney, SETTLEMENT_STATUS_LABELS } from "@repo/domain";
import { Badge } from "@repo/ui/components/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@repo/ui/components/table";
import { ErrorUiComponent } from "@/components/ErrorUiComponent";
import { formatDate } from "@/lib/labels";
import { getSettlements } from "./services";

export const dynamic = "force-dynamic";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

export default async function SettlementsPage(props: {
	params: Promise<{ organizationId: string }>;
}) {
	const { organizationId } = await props.params;
	const { data, error } = await getSettlements(organizationId);

	if (error) {
		return <ErrorUiComponent message={error} />;
	}

	const payable = data?.payable;
	const history = data?.history ?? [];

	return (
		<div className="space-y-6 p-8">
			<div>
				<h1 className="text-lg font-bold">Liquidaciones</h1>
				<p className="text-sm text-muted-foreground">
					Importes de tus ventas entregadas y cobradas, con la comisión de
					Pídelo descontada.
				</p>
			</div>

			<section className="grid gap-3 sm:grid-cols-3">
				<div className="rounded-md border p-4">
					<p className="text-xs text-muted-foreground">Pendiente bruto</p>
					<p className="text-lg font-semibold">
						{formatCup(payable?.grossCents ?? 0)}
					</p>
				</div>
				<div className="rounded-md border p-4">
					<p className="text-xs text-muted-foreground">Comisión Pídelo</p>
					<p className="text-lg font-semibold">
						{formatCup(payable?.commissionCents ?? 0)}
					</p>
				</div>
				<div className="rounded-md border p-4">
					<p className="text-xs text-muted-foreground">Neto a recibir</p>
					<p className="text-lg font-semibold">
						{formatCup(payable?.netCents ?? 0)}
					</p>
				</div>
			</section>

			<p className="text-sm text-muted-foreground">
				{payable?.linesCount ?? 0}{" "}
				{(payable?.linesCount ?? 0) === 1
					? "línea pendiente de liquidar"
					: "líneas pendientes de liquidar"}
				. El equipo de Pídelo confirma el pago y lo refleja aquí.
			</p>

			<section className="space-y-3">
				<h2 className="font-semibold">Historial</h2>
				{history.length === 0 ? (
					<p className="rounded-md border p-6 text-sm text-muted-foreground">
						Todavía no hay liquidaciones registradas.
					</p>
				) : (
					<div className="rounded-md border">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Periodo</TableHead>
									<TableHead>Bruto</TableHead>
									<TableHead>Comisión</TableHead>
									<TableHead>Neto</TableHead>
									<TableHead>Estado</TableHead>
									<TableHead>Pagada</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{history.map((settlement) => (
									<TableRow key={settlement.id}>
										<TableCell className="text-xs">
											{formatDate(settlement.periodStart)} –{" "}
											{formatDate(settlement.periodEnd)}
										</TableCell>
										<TableCell>{formatCup(settlement.grossCents)}</TableCell>
										<TableCell>
											{formatCup(settlement.commissionCents)}
										</TableCell>
										<TableCell>{formatCup(settlement.netCents)}</TableCell>
										<TableCell>
											<Badge
												variant={
													settlement.status === "paid" ? "default" : "outline"
												}
											>
												{SETTLEMENT_STATUS_LABELS[settlement.status]}
											</Badge>
										</TableCell>
										<TableCell>
											{settlement.paidAt ? formatDate(settlement.paidAt) : "—"}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>
				)}
			</section>
		</div>
	);
}
