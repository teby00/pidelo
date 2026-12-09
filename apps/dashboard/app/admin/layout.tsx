import type { Actor } from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { headers } from "next/headers";
import Link from "next/link";
import { forbidden } from "next/navigation";

const links = [
	{ href: "/admin", label: "Resumen" },
	{ href: "/admin/businesses", label: "Negocios" },
	{ href: "/admin/intake-requests", label: "Ingresos" },
	{ href: "/admin/withdrawal-requests", label: "Retiros" },
	{ href: "/admin/orders", label: "Pedidos" },
	{ href: "/admin/delivery", label: "Entregas" },
	{ href: "/admin/settlements", label: "Liquidaciones" },
];

export default async function AdminLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	let actor: Actor;
	const requestHeaders = await headers();

	try {
		actor = await requirePlatformAdmin(requestHeaders);
	} catch {
		forbidden();
	}

	const firstOrganization = actor.memberships[0]?.organizationId;

	return (
		<div className="min-h-svh">
			<header className="border-b">
				<div className="flex flex-wrap items-center gap-4 px-6 py-3">
					<span className="font-bold">Pídelo · Operación</span>
					<nav className="flex flex-wrap gap-3 text-sm text-muted-foreground">
						{links.map((link) => (
							<Link
								key={link.href}
								href={link.href}
								className="transition-colors hover:text-foreground"
							>
								{link.label}
							</Link>
						))}
					</nav>
					{firstOrganization && (
						<Link
							href={`/${firstOrganization}`}
							className="ml-auto text-sm underline underline-offset-4"
						>
							Panel del negocio
						</Link>
					)}
				</div>
			</header>
			<main className="p-6">{children}</main>
		</div>
	);
}
