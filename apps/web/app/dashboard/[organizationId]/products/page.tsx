import { CirclePlus } from "lucide-react";
import Link from "next/link";
import { getProducts } from "@/app/dashboard/[organizationId]/products/services";
import { ErrorUiComponent } from "@/components/ErrorUiComponent";
import { Button } from "@/components/ui/button";
import { columns } from "./columns";
import { DataTable } from "./data-table";

export default async function Products(
  props: PageProps<"/dashboard/[organizationId]/products">
) {
  const organizationId = (await props.params).organizationId;
  const { data: products, error } = await getProducts(organizationId);

  if (error) {
    return <ErrorUiComponent />;
  }

  return (
    <div className="p-8 space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-lg font-bold">Productos</h1>
        <Link href={`/dashboard/${organizationId}/products/new`}>
          <Button variant="outline">
            <CirclePlus /> Crear producto
          </Button>
        </Link>
      </div>
      <DataTable columns={columns} data={products || []} />
    </div>
  );
}
