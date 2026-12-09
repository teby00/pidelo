import { Button } from "@repo/ui/components/button";
import { CirclePlus } from "lucide-react";
import Link from "next/link";
import { getProducts } from "@/app/[organizationId]/products/services";
import { ErrorUiComponent } from "@/components/ErrorUiComponent";
import { getProductColumns } from "./columns";
import { DataTable } from "./data-table";

export default async function Products(props: {
	params: Promise<{ organizationId: string }>;
}) {
	const organizationId = (await props.params).organizationId;
	const { data, error } = await getProducts(organizationId);

	if (error) {
		return <ErrorUiComponent message={error} />;
	}

	return (
		<div className="p-8 space-y-4">
			<div className="flex justify-between items-center">
				<div>
					<h1 className="text-lg font-bold">Productos</h1>
					<p className="text-sm text-muted-foreground">
						Los productos solo se venden cuando Pídelo aprueba inventario en el
						almacén central.
					</p>
				</div>
				<Link href={`/${organizationId}/products/new`}>
					<Button variant="outline">
						<CirclePlus /> Crear producto
					</Button>
				</Link>
			</div>
			<DataTable
				columns={getProductColumns(organizationId)}
				data={data ?? []}
			/>
		</div>
	);
}
