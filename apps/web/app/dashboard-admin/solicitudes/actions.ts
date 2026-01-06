"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { db } from "@/db/initial";
import { solicitudColaborador } from "@/db/schema";
import { auth } from "@/lib/auth";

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
