import { requireBusinessAccess } from "@repo/auth/permissions";
import { BUSINESS_ROLE_LABELS } from "@repo/domain";
import { SidebarInset, SidebarProvider } from "@repo/ui/components/sidebar";
import {
	ArrowDownToLine,
	ArrowUpFromLine,
	Home,
	Package,
	Warehouse,
} from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { forbidden } from "next/navigation";
import { SidebarAdmin } from "@/components/sidebar-admin";

export const metadata: Metadata = {
	title: "Panel de administración | Pídelo",
	description: "Panel de negocios y operación de Pídelo.",
};

export default async function LayoutDashboard(props: {
	params: Promise<{ organizationId: string }>;
	children: React.ReactNode;
}) {
	const { organizationId } = await props.params;

	let role: keyof typeof BUSINESS_ROLE_LABELS;

	try {
		const access = await requireBusinessAccess(await headers(), organizationId);
		role = access.role;
	} catch {
		forbidden();
	}

	const navMain = [
		{
			title: "Inicio",
			url: `/${organizationId}`,
			icon: Home,
		},
		{
			title: "Productos",
			url: `/${organizationId}/products`,
			icon: Package,
		},
		{
			title: "Inventario",
			url: `/${organizationId}/inventory`,
			icon: Warehouse,
		},
		{
			title: "Ingresos al almacén",
			url: `/${organizationId}/intake-requests`,
			icon: ArrowDownToLine,
		},
		{
			title: "Retiros del almacén",
			url: `/${organizationId}/withdrawal-requests`,
			icon: ArrowUpFromLine,
		},
	];

	return (
		<main>
			<SidebarProvider>
				<SidebarAdmin items={navMain} roleLabel={BUSINESS_ROLE_LABELS[role]} />
				<SidebarInset>{props.children}</SidebarInset>
			</SidebarProvider>
		</main>
	);
}
