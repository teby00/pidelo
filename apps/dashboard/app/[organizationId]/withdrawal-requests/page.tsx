import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@repo/ui/components/table";
import { CirclePlus } from "lucide-react";
import Link from "next/link";
import { ErrorUiComponent } from "@/components/ErrorUiComponent";
import { formatDate, withdrawalStatusLabels } from "@/lib/labels";
import { statusVariant } from "@/lib/status-variant";
import { getWithdrawalRequests } from "./services";

export default async function WithdrawalRequestsPage(props: {
	params: Promise<{ organizationId: string }>;
}) {
	const organizationId = (await props.params).organizationId;
	const { data, error } = await getWithdrawalRequests(organizationId);

	if (error) {
		return <ErrorUiComponent message={error} />;
	}

	return (
		<div className="p-8 space-y-4">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-lg font-bold">Solicitudes de retiro</h1>
					<p className="text-sm text-muted-foreground">
						Recupera mercancía del almacén central. El stock se descuenta solo
						cuando Pídelo registra la entrega física.
					</p>
				</div>
				<Link href={`/${organizationId}/withdrawal-requests/new`}>
					<Button variant="outline">
						<CirclePlus /> Nueva solicitud
					</Button>
				</Link>
			</div>

			{(data ?? []).length === 0 ? (
				<p className="rounded-md border p-6 text-sm text-muted-foreground">
					Aún no hay solicitudes de retiro.
				</p>
			) : (
				<div className="rounded-md border">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Fecha</TableHead>
								<TableHead>Estado</TableHead>
								<TableHead>Líneas</TableHead>
								<TableHead>Solicitado</TableHead>
								<TableHead>Entregado</TableHead>
								<TableHead>Recibido por</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{(data ?? []).map((request) => (
								<TableRow key={request.id}>
									<TableCell>{formatDate(request.createdAt)}</TableCell>
									<TableCell>
										<Badge variant={statusVariant(request.status)}>
											{withdrawalStatusLabels[request.status]}
										</Badge>
									</TableCell>
									<TableCell>{request.linesCount}</TableCell>
									<TableCell>{request.totalRequested}</TableCell>
									<TableCell>{request.totalWithdrawn}</TableCell>
									<TableCell>{request.receivedBy ?? "—"}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>
			)}
		</div>
	);
}
