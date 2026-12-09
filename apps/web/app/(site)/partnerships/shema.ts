import z from "zod";

export const sesionSchema = z.object({});

export const identidadSchema = z.object({
	name: z
		.string()
		.trim()
		.min(3, "El nombre de la organización es requerido.")
		.max(80, "Máximo 80 caracteres."),
	email: z
		.union([z.email("Introduzca un correo electrónico válido."), z.literal("")])
		.optional(),
	phone: z
		.string()
		.refine(
			(val) => !val || (/^[0-9]+$/.test(val) && val.length === 8),
			"Introduzca un número de teléfono válido.",
		)
		.optional(),
	address: z.string().trim().max(200, "Máximo 200 caracteres.").optional(),
});

export const propositoSchema = z.object({
	message: z
		.string()
		.trim()
		.min(20, "Describe tu negocio con al menos 20 caracteres.")
		.max(1000, "No es necesario tanta información."),
});
