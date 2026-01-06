import { CirclePlus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { columns } from "./columns";
import { DataTable } from "./data-table";
import { getBanners } from "./services";

export default async function Banners() {
  const { data } = await getBanners();
  return (
    <div className="p-8 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold">Banners</h1>
        <Link href="/dashboard-admin/banners/new">
          <Button variant="outline">
            <CirclePlus className="w-4 h-4" />
            Agregar
          </Button>
        </Link>
      </div>
      <DataTable columns={columns} data={data} />
    </div>
  );
}
