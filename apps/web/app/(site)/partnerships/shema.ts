import z from "zod";

export const sesionSchema = z.object({
  userId: z.string(),
});

export const identidadSchema = z.object({
  /* image: z
    .file()
    .mime(["image/jpeg", "image/png", "image/webp", "image/svg+xml"])
    .max(10_000_000)
    .optional(), */
  name: z.string().min(1, "El nombre de la organización es requerido."),
  email: z.email("Introduzca un correo electrónico válido."),
  phone: z
    .string("Introduzca un número de teléfono válido.")
    .refine(
      (val) => !val || (/^[0-9]+$/.test(val) && val.length === 8),
      "Introduzca un número de teléfono válido.",
    )
    .optional(),
});

export const propositoSchema = z.object({
  message: z
    .string()
    .min(1, "Este campo es requerido para enviar tu solicitud.")
    .max(500, "No es necesario tanta información... "),
});
