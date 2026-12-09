import { listPendingWithdrawalsForPlatform } from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { Badge } from "@repo/ui/components/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@repo/ui/components/table";
import { headers } from "next/headers";
import Link from "next/link";
import { formatDate, withdrawalStatusLabels } from "@/lib/labels";
import { repositories } from "@/lib/repositories";
import { statusVariant } from "@/lib/status-variant";

export default async function AdminWithdrawalRequestsPage(props: {
	searchParams: Promise<{ error?: string; ok?: string }>;
}) {
	const { error, ok } = await props.searchParams;
	const actor = await requirePlatformAdmin(await headers());
	const requests = await listPendingWithdrawalsForPlatform(repositories, actor);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-xl font-bold">Retiros del almacén</h1>
				<p className="text-sm text-muted-foreground">
					Prepara la mercancía y registra la entrega física a cada negocio.
				</p>
			</div>

			{error && (
				<p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
					{error}
				</p>
			)}
			{ok && (
				<p className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
					Retiro entregado correctamente.
				</p>
			)}

			{requests.length === 0 ? (
				<p className="rounded-md border p-6 text-sm text-muted-foreground">
					No hay retiros pendientes de atención.
				</p>
			) : (
				<div className="rounded-md border">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Negocio</TableHead>
								<TableHead>Enviada</TableHead>
								<TableHead>Estado</TableHead>
								<TableHead>Líneas</TableHead>
								<TableHead>Solicitado</TableHead>
								<TableHead />
							</TableRow>
						</TableHeader>
						<TableBody>
							{requests.map((request) => (
								<TableRow key={request.id}>
									<TableCell className="font-medium">
										{request.organizationName ?? request.organizationId}
									</TableCell>
									<TableCell>{formatDate(request.createdAt)}</TableCell>
									<TableCell>
										<Badge variant={statusVariant(request.status)}>
											{withdrawalStatusLabels[request.status]}
										</Badge>
									</TableCell>
									<TableCell>{request.linesCount}</TableCell>
									<TableCell>{request.totalRequested}</TableCell>
									<TableCell className="text-right">
										<Link
											href={`/admin/withdrawal-requests/${request.id}`}
											className="text-sm underline underline-offset-4"
										>
											Atender
										</Link>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>
			)}
		</div>
	);
}
