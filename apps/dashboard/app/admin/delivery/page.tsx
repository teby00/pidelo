import { getDeliveryZone, listDeliveryZones } from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { formatMoney } from "@repo/domain";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { headers } from "next/headers";
import { repositories } from "@/lib/repositories";
import {
	createRateAction,
	createZoneAction,
	deactivateRateAction,
	toggleZoneAction,
} from "./actions";

export const dynamic = "force-dynamic";

function formatCup(cents: number) {
	return formatMoney({ amountCents: cents, currency: "CUP" });
}

function formatRange(minGrams: number, maxGrams: number | null) {
	const min = minGrams / 1000;
	const max = maxGrams === null ? null : maxGrams / 1000;
	return max === null ? `≥ ${min} kg` : `${min} – ${max} kg`;
}

export default async function AdminDeliveryPage(props: {
	searchParams: Promise<{ error?: string; ok?: string }>;
}) {
	const { error, ok } = await props.searchParams;
	const actor = await requirePlatformAdmin(await headers());
	const zones = await listDeliveryZones(repositories, actor);
	const details = await Promise.all(
		zones.map((zone) => getDeliveryZone(repositories, actor, zone.id)),
	);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-xl font-bold">Tarifas de entrega</h1>
				<p className="text-sm text-muted-foreground">
					Define zonas y tramos por peso. Cada compra aplica una sola tarifa
					según la zona elegida y el peso total del carrito.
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

			<form
				action={createZoneAction}
				className="flex flex-wrap items-end gap-2 rounded-lg border p-4"
			>
				<div className="space-y-1">
					<Label htmlFor="zone-name">Nueva zona</Label>
					<Input
						id="zone-name"
						name="name"
						placeholder="Ej. Centro Habana"
						required
					/>
				</div>
				<Button type="submit">Crear zona</Button>
			</form>

			<div className="space-y-4">
				{zones.length === 0 ? (
					<p className="rounded-md border p-6 text-sm text-muted-foreground">
						No hay zonas de entrega configuradas.
					</p>
				) : (
					details.map((zone) =>
						zone ? (
							<article
								key={zone.id}
								className="space-y-4 rounded-lg border p-5"
							>
								<div className="flex flex-wrap items-center justify-between gap-3">
									<div className="flex items-center gap-2">
										<h2 className="font-semibold">{zone.name}</h2>
										<Badge variant={zone.active ? "default" : "outline"}>
											{zone.active ? "Activa" : "Inactiva"}
										</Badge>
									</div>
									<form action={toggleZoneAction}>
										<input type="hidden" name="zoneId" value={zone.id} />
										<input
											type="hidden"
											name="active"
											value={zone.active ? "false" : "true"}
										/>
										<Button type="submit" variant="outline">
											{zone.active ? "Desactivar zona" : "Activar zona"}
										</Button>
									</form>
								</div>

								<div className="overflow-x-auto rounded-md border">
									<table className="w-full text-sm">
										<thead className="bg-muted/50 text-left">
											<tr>
												<th className="p-2">Rango</th>
												<th className="p-2">Tarifa</th>
												<th className="p-2">Estado</th>
												<th className="p-2" />
											</tr>
										</thead>
										<tbody>
											{zone.rates.length === 0 ? (
												<tr>
													<td colSpan={4} className="p-3 text-muted-foreground">
														Sin tarifas. Agrega al menos un tramo para vender en
														esta zona.
													</td>
												</tr>
											) : (
												zone.rates.map((rate) => (
													<tr key={rate.id} className="border-t">
														<td className="p-2">
															{formatRange(
																rate.minWeightGrams,
																rate.maxWeightGrams,
															)}
														</td>
														<td className="p-2">{formatCup(rate.feeCents)}</td>
														<td className="p-2">
															{rate.active ? "Activa" : "Inactiva"}
														</td>
														<td className="p-2 text-right">
															{rate.active && (
																<form action={deactivateRateAction}>
																	<input
																		type="hidden"
																		name="rateId"
																		value={rate.id}
																	/>
																	<Button
																		type="submit"
																		variant="outline"
																		size="sm"
																	>
																		Desactivar
																	</Button>
																</form>
															)}
														</td>
													</tr>
												))
											)}
										</tbody>
									</table>
								</div>

								<form
									action={createRateAction}
									className="flex flex-wrap items-end gap-2 border-t pt-4"
								>
									<input type="hidden" name="zoneId" value={zone.id} />
									<div className="space-y-1">
										<Label>Peso mínimo (kg)</Label>
										<Input
											name="minWeightKg"
											type="number"
											min="0"
											step="0.1"
											defaultValue="0"
											required
										/>
									</div>
									<div className="space-y-1">
										<Label>Peso máximo (kg, vacío = sin límite)</Label>
										<Input
											name="maxWeightKg"
											type="number"
											min="0"
											step="0.1"
										/>
									</div>
									<div className="space-y-1">
										<Label>Tarifa (CUP)</Label>
										<Input
											name="fee"
											type="number"
											min="0"
											step="0.01"
											required
										/>
									</div>
									<Button type="submit" variant="outline">
										Agregar tramo
									</Button>
								</form>
							</article>
						) : null,
					)
				)}
			</div>
		</div>
	);
}
