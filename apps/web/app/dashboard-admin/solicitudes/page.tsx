import { columns } from "./columns";
import { DataTable } from "./data-table";
import { getSolicitudes } from "./services";

export default async function SolicitudesAdmin() {
  const { data } = await getSolicitudes();

  return (
    <div className="p-8 space-y-4">
      <h1 className="text-lg font-bold">Solicitudes de colaboración</h1>
      <DataTable columns={columns} data={data || []} />
    </div>
  );
}
