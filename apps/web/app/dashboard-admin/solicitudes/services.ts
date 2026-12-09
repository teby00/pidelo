import { db, solicitudColaborador } from "@repo/db";
import { eq } from "drizzle-orm";

export async function getSolicitudes() {
	try {
		const solicitudes = await db
			.select()
			.from(solicitudColaborador)
			.where(eq(solicitudColaborador.status, "pending"));

		return {
			data: solicitudes,
			error: null,
		};
	} catch (error) {
		console.log(error);
		return {
			error: "Error al recuperar solicitudes.",
			data: null,
		};
	}
}
