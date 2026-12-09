import {
	getPayableSettlement,
	listAllBusinesses,
	listPlatformSettlements,
} from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { formatMoney, SETTLEMENT_STATUS_LABELS } from "@repo/domain";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { headers } from "next/headers";
import { formatDate } from "@/lib/labels";
import { repositories } from "@/lib/repositories";
import { createSettlementAction, markSettlementPaidAction } from "./actions";

export const dynamic = "force-dynamic";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

export default async function AdminSettlementsPage(props: {
	searchParams: Promise<{ error?: string; ok?: string }>;
}) {
	const { error, ok } = await props.searchParams;
	const actor = await requirePlatformAdmin(await headers());
	const [businesses, settlements] = await Promise.all([
		listAllBusinesses(repositories, actor),
		listPlatformSettlements(repositories, actor),
	]);

	const approved = businesses.filter(
		(business) => business.status === "approved",
	);
	const payables = await Promise.all(
		approved.map((business) =>
			getPayableSettlement(repositories, actor, business.organizationId),
		),
	);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-xl font-bold">Liquidaciones</h1>
				<p className="text-sm text-muted-foreground">
					Rinde a cada negocio el neto de sus ventas entregadas y cobradas,
					descontando la comisión de Pídelo.
				</p>
			</div>

			{error && (
				<p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
					{error}
				</p>
			)}
			{ok && (
				<p className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
					Cambios guardados.
				</p>
			)}

			<section className="space-y-3">
				<h2 className="font-semibold">Pendiente de liquidar</h2>
				{payables.length === 0 ? (
					<p className="rounded-md border p-6 text-sm text-muted-foreground">
						No hay negocios aprobados.
					</p>
				) : (
					<div className="space-y-3">
						{payables.map((preview) => (
							<article
								key={preview.organizationId}
								className="space-y-3 rounded-lg border p-4"
							>
								<div className="flex flex-wrap items-start justify-between gap-3">
									<div>
										<h3 className="font-medium">{preview.organizationName}</h3>
										<p className="text-xs text-muted-foreground">
											{preview.linesCount}{" "}
											{preview.linesCount === 1 ? "línea" : "líneas"} sin
											liquidar
										</p>
									</div>
									<div className="text-right text-sm">
										<p>Bruto {formatCup(preview.grossCents)}</p>
										<p className="text-muted-foreground">
											Comisión {formatCup(preview.commissionCents)}
										</p>
										<p className="font-semibold">
											Neto {formatCup(preview.netCents)}
										</p>
									</div>
								</div>

								{preview.linesCount > 0 && (
									<form
										action={createSettlementAction}
										className="flex flex-wrap items-end gap-2"
									>
										<input
											type="hidden"
											name="organizationId"
											value={preview.organizationId}
										/>
										<Input
											name="notes"
											placeholder="Referencia o notas"
											className="w-64"
										/>
										<Button type="submit">Crear liquidación</Button>
									</form>
								)}
							</article>
						))}
					</div>
				)}
			</section>

			<section className="space-y-3">
				<h2 className="font-semibold">Historial</h2>
				{settlements.length === 0 ? (
					<p className="rounded-md border p-6 text-sm text-muted-foreground">
						Todavía no hay liquidaciones.
					</p>
				) : (
					<div className="overflow-x-auto rounded-lg border">
						<table className="w-full text-sm">
							<thead className="bg-muted/50 text-left">
								<tr>
									<th className="p-3">Negocio</th>
									<th className="p-3">Periodo</th>
									<th className="p-3">Bruto</th>
									<th className="p-3">Comisión</th>
									<th className="p-3">Neto</th>
									<th className="p-3">Estado</th>
									<th className="p-3" />
								</tr>
							</thead>
							<tbody>
								{settlements.map((settlement) => (
									<tr key={settlement.id} className="border-t">
										<td className="p-3">{settlement.organizationName}</td>
										<td className="p-3 text-xs">
											{formatDate(settlement.periodStart)} –{" "}
											{formatDate(settlement.periodEnd)}
										</td>
										<td className="p-3">{formatCup(settlement.grossCents)}</td>
										<td className="p-3">
											{formatCup(settlement.commissionCents)}
										</td>
										<td className="p-3">{formatCup(settlement.netCents)}</td>
										<td className="p-3">
											<Badge
												variant={
													settlement.status === "paid" ? "default" : "outline"
												}
											>
												{SETTLEMENT_STATUS_LABELS[settlement.status]}
											</Badge>
										</td>
										<td className="p-3 text-right">
											{settlement.status === "pending" && (
												<form action={markSettlementPaidAction}>
													<input
														type="hidden"
														name="settlementId"
														value={settlement.id}
													/>
													<Button type="submit" variant="outline" size="sm">
														Marcar pagada
													</Button>
												</form>
											)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</div>
	);
}
