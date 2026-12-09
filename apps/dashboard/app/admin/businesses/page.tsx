import { listPendingBusinesses } from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { headers } from "next/headers";
import { formatDate } from "@/lib/labels";
import { repositories } from "@/lib/repositories";
import { approveBusinessAction, rejectBusinessAction } from "./actions";

export default async function AdminBusinessesPage(props: {
	searchParams: Promise<{ error?: string; ok?: string }>;
}) {
	const { error, ok } = await props.searchParams;
	const actor = await requirePlatformAdmin(await headers());
	const businesses = await listPendingBusinesses(repositories, actor);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-xl font-bold">Solicitudes de negocio</h1>
				<p className="text-sm text-muted-foreground">
					Revisa la información enviada y aprueba o rechaza el acceso al
					marketplace.
				</p>
			</div>

			{error && (
				<p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
					{error}
				</p>
			)}
			{ok && (
				<p className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
					Solicitud {ok}.
				</p>
			)}

			{businesses.length === 0 ? (
				<p className="rounded-md border p-6 text-sm text-muted-foreground">
					No hay solicitudes pendientes.
				</p>
			) : (
				<div className="space-y-4">
					{businesses.map((business) => (
						<article
							key={business.id}
							className="space-y-4 rounded-lg border p-5"
						>
							<div className="flex flex-wrap items-start justify-between gap-3">
								<div>
									<h2 className="font-semibold">{business.organizationName}</h2>
									<p className="text-xs text-muted-foreground">
										Enviada el {formatDate(business.submittedAt)}
									</p>
								</div>
								<Badge variant="outline">Pendiente</Badge>
							</div>

							<p className="whitespace-pre-line text-sm">
								{business.description}
							</p>

							<dl className="grid gap-2 text-sm sm:grid-cols-2">
								<div>
									<dt className="text-muted-foreground">Teléfono</dt>
									<dd>{business.phone ?? "—"}</dd>
								</div>
								<div>
									<dt className="text-muted-foreground">Dirección</dt>
									<dd>{business.address ?? "—"}</dd>
								</div>
							</dl>

							<div className="flex flex-wrap items-end gap-3 border-t pt-4">
								<form action={approveBusinessAction}>
									<input type="hidden" name="businessId" value={business.id} />
									<Button type="submit">Aprobar negocio</Button>
								</form>

								<form
									action={rejectBusinessAction}
									className="flex items-end gap-2"
								>
									<input type="hidden" name="businessId" value={business.id} />
									<div className="space-y-1">
										<Label htmlFor={`reason-${business.id}`}>Motivo</Label>
										<Input
											id={`reason-${business.id}`}
											name="reason"
											placeholder="Motivo del rechazo"
											className="w-64"
										/>
									</div>
									<Button type="submit" variant="outline">
										Rechazar
									</Button>
								</form>
							</div>
						</article>
					))}
				</div>
			)}
		</div>
	);
}
