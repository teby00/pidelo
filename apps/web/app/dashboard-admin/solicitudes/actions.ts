"use server";

import { auth } from "@repo/auth";
import { db, solicitudColaborador } from "@repo/db";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

export async function aceptarSolicitud(id: string) {
	try {
		const headersList = await headers();
		const session = await auth.api.getSession({ headers: headersList });
		const [solicitud] = await db
			.update(solicitudColaborador)
			.set({
				status: "accept",
			})
			.where(eq(solicitudColaborador.id, id))
			.returning({ name: solicitudColaborador.name });

		if (!solicitud) {
			throw new Error("La solicitud no existe.");
		}

		await auth.api.createOrganization({
			body: {
				name: solicitud.name,
				slug: solicitud.name.toLowerCase().replace(/ /g, "-"),
				userId: session?.user.id,
			},
			headers: headersList,
		});
		revalidatePath("/dashboard-admin/solicitudes");
		return {
			data: "Solicitud aceptada",
			error: null,
		};
	} catch (e) {
		console.error(e);
		return {
			data: null,
			error: "Error al aceptar la solicitud.",
		};
	}
}

export async function rechazarSolicitud(id: string) {
	try {
		db.update(solicitudColaborador)
			.set({
				status: "reject",
			})
			.where(eq(solicitudColaborador.id, id));
		revalidatePath("/dashboard-admin/solicitudes");
		return {
			data: "Solicitud rechazada",
			error: null,
		};
	} catch (e) {
		console.error(e);
		return {
			data: null,
			error: "Error al rechazar la solicitud.",
		};
	}
}
