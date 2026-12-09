import { z } from "zod";

export const newProductSchema = z.object({
	title: z.string().nonempty("El título del producto es requerido."),
	description: z.string().nonempty("La descripción del producto es requerida."),
	category: z.string().nonempty("La categoría es requerida."),
	price: z.coerce.number().positive("El precio debe ser un número positivo."),
	images: z.array(z.instanceof(File)).optional(),
	options: z.array(
		z.object({
			name: z.string().nonempty("El nombre de la opción es requerido."),
			values: z.array(z.object({ value: z.string() })),
		}),
	),
	variants: z.array(
		z.object({
			options: z.array(z.string()),
			price: z.coerce.number().nonnegative(),
			weight: z.coerce.number().nonnegative(),
			image: z.instanceof(File).optional().or(z.string()),
		}),
	),
});
