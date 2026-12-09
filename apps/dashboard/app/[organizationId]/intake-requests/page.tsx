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
import { formatDate, intakeStatusLabels } from "@/lib/labels";
import { statusVariant } from "@/lib/status-variant";
import { getIntakeRequests } from "./services";

export default async function IntakeRequestsPage(props: {
	params: Promise<{ organizationId: string }>;
}) {
	const organizationId = (await props.params).organizationId;
	const { data, error } = await getIntakeRequests(organizationId);

	if (error) {
		return <ErrorUiComponent message={error} />;
	}

	return (
		<div className="p-8 space-y-4">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-lg font-bold">Solicitudes de ingreso</h1>
					<p className="text-sm text-muted-foreground">
						Lleva mercancía al almacén central. Solo lo aceptado por Pídelo se
						vuelve inventario vendible.
					</p>
				</div>
				<Link href={`/${organizationId}/intake-requests/new`}>
					<Button variant="outline">
						<CirclePlus /> Nueva solicitud
					</Button>
				</Link>
			</div>

			{(data ?? []).length === 0 ? (
				<p className="rounded-md border p-6 text-sm text-muted-foreground">
					Aún no hay solicitudes de ingreso.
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
								<TableHead>Aceptado</TableHead>
								<TableHead>Notas</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{(data ?? []).map((request) => (
								<TableRow key={request.id}>
									<TableCell>{formatDate(request.createdAt)}</TableCell>
									<TableCell>
										<Badge variant={statusVariant(request.status)}>
											{intakeStatusLabels[request.status]}
										</Badge>
									</TableCell>
									<TableCell>{request.linesCount}</TableCell>
									<TableCell>{request.totalRequested}</TableCell>
									<TableCell>{request.totalAccepted}</TableCell>
									<TableCell className="max-w-[280px] truncate text-muted-foreground">
										{request.rejectionReason ?? request.notes ?? "—"}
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
