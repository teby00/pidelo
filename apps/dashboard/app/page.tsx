import { getActor } from "@repo/auth/permissions";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function Home() {
	const actor = await getActor(await headers());
	const firstMembership = actor?.memberships[0];

	if (firstMembership) {
		redirect(`/${firstMembership.organizationId}`);
	}

	return (
		<main className="flex min-h-svh flex-col items-center justify-center gap-4 p-8 text-center">
			<h1 className="text-2xl font-bold">Pídelo · Panel</h1>
			<p className="max-w-md text-sm text-muted-foreground">
				{actor
					? "Tu cuenta todavía no pertenece a un negocio activo. Solicita acceso desde el portal de Pídelo o pide a un propietario que te invite."
					: "Inicia sesión en el portal de Pídelo y vuelve a este panel para administrar tu negocio."}
			</p>
			<a
				className="text-sm underline underline-offset-4"
				href="http://localhost:3000/login"
			>
				Ir al portal de Pídelo
			</a>
		</main>
	);
}
