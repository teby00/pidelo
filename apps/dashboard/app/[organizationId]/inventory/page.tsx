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
import { getInventory } from "./services";

export default async function InventoryPage(props: {
	params: Promise<{ organizationId: string }>;
}) {
	const organizationId = (await props.params).organizationId;
	const { data, error } = await getInventory(organizationId);

	if (error) {
		return <ErrorUiComponent message={error} />;
	}

	return (
		<div className="p-8 space-y-4">
			<div>
				<h1 className="text-lg font-bold">Inventario</h1>
				<p className="text-sm text-muted-foreground">
					Existencias aprobadas por Pídelo en el almacén central y atribuidas a
					tu negocio. Solo el equipo de Pídelo puede ajustar cantidades físicas.
				</p>
			</div>

			{(data ?? []).length === 0 ? (
				<p className="rounded-md border p-6 text-sm text-muted-foreground">
					Todavía no tienes inventario aprobado. Crea una solicitud de ingreso
					para llevar mercancía al almacén.
				</p>
			) : (
				<div className="rounded-md border">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Producto</TableHead>
								<TableHead>SKU</TableHead>
								<TableHead>Almacén</TableHead>
								<TableHead>Peso</TableHead>
								<TableHead>Disponible</TableHead>
								<TableHead>Reservado</TableHead>
								<TableHead>Total</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{(data ?? []).map((item) => (
								<TableRow key={item.variantId}>
									<TableCell className="font-medium">
										{item.productTitle}
									</TableCell>
									<TableCell className="text-muted-foreground">
										{item.variantSku}
									</TableCell>
									<TableCell>{item.warehouseName}</TableCell>
									<TableCell>
										{(item.weightGrams / 1000).toLocaleString("es-CU")} kg
									</TableCell>
									<TableCell>
										<Badge variant={item.available > 0 ? "default" : "outline"}>
											{item.available}
										</Badge>
									</TableCell>
									<TableCell>{item.quantityReserved}</TableCell>
									<TableCell>{item.quantityOnHand}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>
			)}
		</div>
	);
}
