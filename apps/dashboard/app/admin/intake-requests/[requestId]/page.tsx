import { getIntakeRequestForPlatform } from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { NotFoundError } from "@repo/domain";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@repo/ui/components/table";
import { Textarea } from "@repo/ui/components/textarea";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate, intakeStatusLabels } from "@/lib/labels";
import { repositories } from "@/lib/repositories";
import { statusVariant } from "@/lib/status-variant";
import { reviewIntakeRequestAction } from "../actions";

export default async function AdminIntakeRequestDetail(props: {
	params: Promise<{ requestId: string }>;
	searchParams: Promise<{ error?: string }>;
}) {
	const { requestId } = await props.params;
	const { error } = await props.searchParams;
	const actor = await requirePlatformAdmin(await headers());

	let request: Awaited<ReturnType<typeof getIntakeRequestForPlatform>>;

	try {
		request = await getIntakeRequestForPlatform(repositories, actor, requestId);
	} catch (caught) {
		if (caught instanceof NotFoundError) notFound();
		throw caught;
	}

	const isPending = request.status === "pending";

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<Link
						href="/admin/intake-requests"
						className="text-sm text-muted-foreground underline underline-offset-4"
					>
						← Volver a ingresos
					</Link>
					<h1 className="mt-2 text-xl font-bold">
						{request.organizationName ?? "Negocio"}
					</h1>
					<p className="text-sm text-muted-foreground">
						Solicitud enviada el {formatDate(request.createdAt)}
					</p>
				</div>
				<Badge variant={statusVariant(request.status)}>
					{intakeStatusLabels[request.status]}
				</Badge>
			</div>

			{request.notes && (
				<p className="rounded-md border bg-muted/30 p-4 text-sm whitespace-pre-line">
					{request.notes}
				</p>
			)}

			{error && (
				<p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
					{error}
				</p>
			)}

			<form action={reviewIntakeRequestAction} className="space-y-4">
				<input type="hidden" name="requestId" value={request.id} />

				<div className="rounded-md border">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Producto</TableHead>
								<TableHead>SKU</TableHead>
								<TableHead>Solicitado</TableHead>
								<TableHead>Recibido</TableHead>
								<TableHead>Aceptado</TableHead>
								<TableHead>Motivo por línea</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{request.lines.map((line) => (
								<TableRow key={line.id}>
									<TableCell className="font-medium">
										<input type="hidden" name="lineId" value={line.id} />
										{line.productTitle}
									</TableCell>
									<TableCell className="text-muted-foreground">
										{line.variantSku}
									</TableCell>
									<TableCell>{line.requestedQuantity}</TableCell>
									<TableCell>
										{isPending ? (
											<Input
												type="number"
												name={`received-${line.id}`}
												min={0}
												max={line.requestedQuantity}
												defaultValue={
													line.receivedQuantity || line.requestedQuantity
												}
												className="w-20"
											/>
										) : (
											line.receivedQuantity
										)}
									</TableCell>
									<TableCell>
										{isPending ? (
											<Input
												type="number"
												name={`accepted-${line.id}`}
												min={0}
												max={line.receivedQuantity || line.requestedQuantity}
												defaultValue={
													line.acceptedQuantity || line.requestedQuantity
												}
												className="w-20"
											/>
										) : (
											line.acceptedQuantity
										)}
									</TableCell>
									<TableCell>
										{isPending ? (
											<Input
												name={`lineReason-${line.id}`}
												defaultValue={line.rejectionReason ?? ""}
												placeholder="Opcional"
												className="w-48"
											/>
										) : (
											(line.rejectionReason ?? "—")
										)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>

				{isPending ? (
					<div className="space-y-4">
						<div className="space-y-1">
							<Label htmlFor="rejectionReason">
								Motivo general del ajuste o rechazo (opcional)
							</Label>
							<Textarea
								id="rejectionReason"
								name="rejectionReason"
								rows={3}
								placeholder="Ejemplo: la mercancía llegó incompleta o dañada."
							/>
						</div>
						<Button type="submit">Registrar recepción</Button>
					</div>
				) : (
					<p className="text-sm text-muted-foreground">
						Esta solicitud ya fue revisada.
						{request.rejectionReason
							? ` Motivo: ${request.rejectionReason}`
							: ""}
					</p>
				)}
			</form>
		</div>
	);
}
