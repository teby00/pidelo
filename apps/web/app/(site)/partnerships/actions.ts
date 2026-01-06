"use server";

import { db } from "@/db/initial";
import { solicitudColaborador } from "@/db/schema";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { identidadSchema, propositoSchema, sesionSchema } from "./shema";

const formSchema = identidadSchema.merge(propositoSchema).merge(sesionSchema);

export async function addSolicitudColaborador(
  data: z.infer<typeof formSchema>
) {
  const { userId, name, phone, message } = data;

  try {
    await db.insert(solicitudColaborador).values({
      userId,
      name,
      phone,
      message,
      status: "pending",
      createdAt: new Date(),
    });
  } catch (error) {
    return {
      message: "Error de base de datos: no se pudo crear la solicitud.",
    };
  }

  revalidatePath("/(site)/partnerships");
  return {
    message: "Solicitud de colaboración enviada con éxito.",
  };
}
