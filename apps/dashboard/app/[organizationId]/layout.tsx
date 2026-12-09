import { getBusinessForOrganization } from "@repo/application";
import { requireBusinessAccess } from "@repo/auth/permissions";
import {
	BUSINESS_ROLE_LABELS,
	BUSINESS_STATUS_LABELS,
	canBusinessSell,
} from "@repo/domain";
import { SidebarInset, SidebarProvider } from "@repo/ui/components/sidebar";
import {
	ArrowDownToLine,
	ArrowUpFromLine,
	Home,
	Package,
	ShieldCheck,
	ShoppingBag,
	Wallet,
	Warehouse,
} from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { forbidden } from "next/navigation";
import { SidebarAdmin } from "@/components/sidebar-admin";
import { repositories } from "@/lib/repositories";

export const metadata: Metadata = {
	title: "Panel de administración | Pídelo",
	description: "Panel de negocios y operación de Pídelo.",
};

export default async function LayoutDashboard(props: {
	params: Promise<{ organizationId: string }>;
	children: React.ReactNode;
}) {
	const { organizationId } = await props.params;

	let access: Awaited<ReturnType<typeof requireBusinessAccess>>;
	const requestHeaders = await headers();

	try {
		access = await requireBusinessAccess(requestHeaders, organizationId);
	} catch {
		forbidden();
	}

	const role = access.role;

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
		{
			title: "Pedidos",
			url: `/${organizationId}/orders`,
			icon: ShoppingBag,
		},
		{
			title: "Liquidaciones",
			url: `/${organizationId}/settlements`,
			icon: Wallet,
		},
	];

	if (access.actor.platformRole === "ADMIN") {
		navMain.push({
			title: "Operación Pídelo",
			url: "/admin",
			icon: ShieldCheck,
		});
	}

	const business = await getBusinessForOrganization(
		repositories,
		access.actor,
		organizationId,
	).catch(() => null);

	return (
		<main>
			<SidebarProvider>
				<SidebarAdmin items={navMain} roleLabel={BUSINESS_ROLE_LABELS[role]} />
				<SidebarInset>
					{business && !canBusinessSell(business.status) && (
						<div className="border-b bg-amber-500/10 px-6 py-3 text-sm">
							<strong>{BUSINESS_STATUS_LABELS[business.status]}.</strong>{" "}
							{business.status === "pending"
								? "Tu negocio podrá publicar y vender cuando el equipo de Pídelo apruebe la solicitud. Mientras tanto puedes preparar tu catálogo."
								: "Tu negocio no está aprobado para vender en el marketplace. Revisa el motivo con el equipo de Pídelo."}
						</div>
					)}
					{props.children}
				</SidebarInset>
			</SidebarProvider>
		</main>
	);
}
