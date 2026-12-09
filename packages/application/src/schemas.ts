import { z } from "zod";

const id = z.string().trim().min(1, "Identificador inválido.");
const cents = z.number().int("El importe debe estar en centavos enteros.").min(0);

export const productImageSchema = z.object({
	url: z.string().url(),
	publicId: z.string().min(1),
	position: z.number().int().min(0).optional(),
});

export const productOptionSchema = z.object({
	name: z.string().trim().min(1).max(30, "Máximo 30 caracteres."),
	values: z.array(z.string().trim().min(1)).min(1, "Cada opción necesita al menos un valor."),
});

export const productVariantSchema = z.object({
	sku: z.string().trim().min(1).max(30).optional(),
	priceCents: cents,
	weightGrams: z.number().int("El peso debe estar en gramos enteros.").min(1, "El peso debe ser mayor que cero."),
	optionValues: z.array(
		z.object({
			option: z.string().trim().min(1),
			value: z.string().trim().min(1),
		}),
	),
	image: productImageSchema.optional(),
});

export const createProductSchema = z.object({
	title: z.string().trim().min(1).max(30, "Máximo 30 caracteres."),
	description: z.string().trim().min(1, "La descripción es obligatoria."),
	priceCents: cents,
	categoryId: z.string().trim().min(1, "La categoría es obligatoria."),
	images: z.array(productImageSchema).default([]),
	options: z.array(productOptionSchema).default([]),
	variants: z.array(productVariantSchema).default([]),
});

export const updateProductDetailsSchema = z.object({
	title: z.string().trim().min(1).max(30),
	description: z.string().trim().min(1),
	categoryId: z.string().trim().min(1, "La categoría es obligatoria."),
});

export const updateVariantSchema = z.object({
	priceCents: cents,
	weightGrams: z.number().int().min(1),
});

export const requestLinesSchema = z
	.array(
		z.object({
			variantId: id,
			quantity: z.number().int().min(1, "La cantidad debe ser al menos 1."),
		}),
	)
	.min(1, "Debes indicar al menos un producto.");

export const createIntakeRequestSchema = z.object({
	notes: z.string().trim().max(1000).nullable().default(null),
	lines: requestLinesSchema,
});

export const intakeDecisionSchema = z.object({
	lineId: id,
	receivedQuantity: z.number().int().min(0),
	acceptedQuantity: z.number().int().min(0),
	rejectionReason: z.string().trim().max(500).nullable().default(null),
});

export const reviewIntakeRequestSchema = z.object({
	decisions: z.array(intakeDecisionSchema).min(1),
	rejectionReason: z.string().trim().max(500).nullable().default(null),
});

export const createWithdrawalRequestSchema = z.object({
	notes: z.string().trim().max(1000).nullable().default(null),
	lines: requestLinesSchema,
});

export const prepareWithdrawalSchema = z.object({
	decisions: z
		.array(
			z.object({
				lineId: id,
				preparedQuantity: z.number().int().min(0),
			}),
		)
		.min(1),
});

export const completeWithdrawalSchema = z.object({
	receivedBy: z.string().trim().min(1, "Indica quién recibe la mercancía."),
	decisions: z
		.array(
			z.object({
				lineId: id,
				withdrawnQuantity: z.number().int().min(0),
			}),
		)
		.min(1),
});

export const addToCartSchema = z.object({
	variantId: id,
	quantity: z
		.number()
		.int()
		.min(1, "La cantidad debe ser al menos 1.")
		.max(99, "Máximo 99 unidades por variante.")
		.default(1),
});

export const updateCartItemSchema = z.object({
	itemId: id,
	quantity: z.number().int().min(0).max(99, "Máximo 99 unidades por variante."),
});

export const removeCartItemSchema = z.object({
	itemId: id,
});

export type CreateProductInputDto = z.infer<typeof createProductSchema>;
export type CreateIntakeRequestInputDto = z.infer<typeof createIntakeRequestSchema>;
export type ReviewIntakeRequestInputDto = z.infer<typeof reviewIntakeRequestSchema>;
export type CreateWithdrawalRequestInputDto = z.infer<typeof createWithdrawalRequestSchema>;
export type PrepareWithdrawalInputDto = z.infer<typeof prepareWithdrawalSchema>;
export type CompleteWithdrawalInputDto = z.infer<typeof completeWithdrawalSchema>;
