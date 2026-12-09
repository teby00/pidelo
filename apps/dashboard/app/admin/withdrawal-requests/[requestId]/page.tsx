import { getWithdrawalRequestForPlatform } from "@repo/application";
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
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate, withdrawalStatusLabels } from "@/lib/labels";
import { repositories } from "@/lib/repositories";
import { statusVariant } from "@/lib/status-variant";
import { completeWithdrawalAction, prepareWithdrawalAction } from "../actions";

export default async function AdminWithdrawalDetail(props: {
	params: Promise<{ requestId: string }>;
	searchParams: Promise<{ error?: string }>;
}) {
	const { requestId } = await props.params;
	const { error } = await props.searchParams;
	const actor = await requirePlatformAdmin(await headers());

	let request: Awaited<ReturnType<typeof getWithdrawalRequestForPlatform>>;

	try {
		request = await getWithdrawalRequestForPlatform(
			repositories,
			actor,
			requestId,
		);
	} catch (caught) {
		if (caught instanceof NotFoundError) notFound();
		throw caught;
	}

	const isPending = request.status === "pending";
	const isPrepared = request.status === "prepared";

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<Link
						href="/admin/withdrawal-requests"
						className="text-sm text-muted-foreground underline underline-offset-4"
					>
						← Volver a retiros
					</Link>
					<h1 className="mt-2 text-xl font-bold">
						{request.organizationName ?? "Negocio"}
					</h1>
					<p className="text-sm text-muted-foreground">
						Solicitud enviada el {formatDate(request.createdAt)}
					</p>
				</div>
				<Badge variant={statusVariant(request.status)}>
					{withdrawalStatusLabels[request.status]}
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

			{isPending ? (
				<form action={prepareWithdrawalAction} className="space-y-4">
					<input type="hidden" name="requestId" value={request.id} />
					<p className="text-sm text-muted-foreground">
						Indica cuántas unidades quedaron preparadas. Se reservarán hasta
						registrar la entrega física.
					</p>

					<div className="rounded-md border">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Producto</TableHead>
									<TableHead>SKU</TableHead>
									<TableHead>Solicitado</TableHead>
									<TableHead>Preparado</TableHead>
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
											<Input
												type="number"
												name={`prepared-${line.id}`}
												min={0}
												max={line.requestedQuantity}
												defaultValue={line.requestedQuantity}
												className="w-20"
											/>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>

					<Button type="submit">Marcar como preparado</Button>
				</form>
			) : (
				<form action={completeWithdrawalAction} className="space-y-4">
					<input type="hidden" name="requestId" value={request.id} />
					<p className="text-sm text-muted-foreground">
						{isPrepared
							? "Registra la cantidad que el negocio retira físicamente y quién la recibe."
							: "Este retiro ya fue completado."}
					</p>

					<div className="rounded-md border">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Producto</TableHead>
									<TableHead>SKU</TableHead>
									<TableHead>Solicitado</TableHead>
									<TableHead>Preparado</TableHead>
									<TableHead>Entregado</TableHead>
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
										<TableCell>{line.preparedQuantity}</TableCell>
										<TableCell>
											{isPrepared ? (
												<Input
													type="number"
													name={`withdrawn-${line.id}`}
													min={0}
													max={line.preparedQuantity}
													defaultValue={line.preparedQuantity}
													className="w-20"
												/>
											) : (
												line.withdrawnQuantity
											)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>

					{isPrepared ? (
						<div className="space-y-4">
							<div className="space-y-1">
								<Label htmlFor="receivedBy">Persona que recibe</Label>
								<Input
									id="receivedBy"
									name="receivedBy"
									placeholder="Nombre y documento de quien recoge"
									className="max-w-md"
								/>
							</div>
							<Button type="submit">Registrar entrega</Button>
						</div>
					) : (
						<p className="text-sm text-muted-foreground">
							Recibido por: {request.receivedBy ?? "—"}
						</p>
					)}
				</form>
			)}
		</div>
	);
}
