import { eq } from "drizzle-orm";
import { db } from "@/db/initial";
import { solicitudColaborador } from "@/db/schema";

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
