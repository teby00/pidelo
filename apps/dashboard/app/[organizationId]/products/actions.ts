"use server";

import {
	createProduct,
	softDeleteProduct,
	updateProductDetails,
	updateVariant,
} from "@repo/application";
import { requireBusinessAccess } from "@repo/auth/permissions";
import { kgToGrams, toCents } from "@repo/domain";
import { v2 as cloudinary } from "cloudinary";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import type { z } from "zod";
import { repositories } from "@/lib/repositories";
import { type ActionResult, fail, ok } from "@/lib/result";
import { newProductSchema } from "./new/shema";

async function uploadImageToCloudinary(
	file: File,
): Promise<{ url: string; publicId: string } | null> {
	if (!(file instanceof File) || file.size === 0) return null;

	const arrayBuffer = await file.arrayBuffer();
	const buffer = Buffer.from(arrayBuffer);

	return new Promise((resolve, reject) => {
		const uploadStream = cloudinary.uploader.upload_stream(
			{ folder: "pidelo/products" },
			(error, result) => {
				if (error) return reject(error);
				if (!result) {
					return reject(new Error("No se obtuvo respuesta de Cloudinary"));
				}
				resolve({ url: result.secure_url, publicId: result.public_id });
			},
		);
		uploadStream.end(buffer);
	});
}

export async function addProduct(
	organizationId: string,
	raw: z.infer<typeof newProductSchema>,
): Promise<ActionResult<{ id: string }>> {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"catalog:write",
		);

		const data = newProductSchema.parse(raw);

		const optionDefs = data.options
			.map((option) => ({
				name: option.name.trim(),
				values: option.values
					.map((value) => value.value.trim())
					.filter((value) => value.length > 0),
			}))
			.filter((option) => option.name.length > 0 && option.values.length > 0);

		const generalImages: { url: string; publicId: string; position: number }[] =
			[];

		for (const [index, image] of (data.images ?? []).entries()) {
			if (image instanceof File) {
				const uploaded = await uploadImageToCloudinary(image);
				if (uploaded) {
					generalImages.push({ ...uploaded, position: index });
				}
			}
		}

		const variantImages = new Map<number, { url: string; publicId: string }>();

		for (const [index, variant] of data.variants.entries()) {
			if (variant.image instanceof File) {
				const uploaded = await uploadImageToCloudinary(variant.image);
				if (uploaded) variantImages.set(index, uploaded);
			}
		}

		const variants = data.variants.map((variant, index) => ({
			priceCents: toCents(variant.price),
			weightGrams: kgToGrams(variant.weight),
			optionValues: variant.options.map((value, optionIndex) => ({
				option: optionDefs[optionIndex]?.name ?? "",
				value,
			})),
			image: variantImages.get(index),
		}));

		const result = await createProduct(repositories, actor, organizationId, {
			title: data.title,
			description: data.description,
			priceCents: toCents(data.price),
			categoryId: data.category,
			images: generalImages,
			options: optionDefs,
			variants,
		});

		revalidatePath(`/${organizationId}/products`);
		return ok(result);
	} catch (error) {
		return fail(error, "Error al agregar el producto.");
	}
}

export async function deleteProductAction(
	organizationId: string,
	productId: string,
): Promise<ActionResult<{ hasStock: boolean }>> {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"catalog:write",
		);

		const result = await softDeleteProduct(
			repositories,
			actor,
			organizationId,
			productId,
		);

		revalidatePath(`/${organizationId}/products`);
		return ok(result);
	} catch (error) {
		return fail(error, "No se pudo eliminar el producto.");
	}
}

export async function updateProductAction(
	organizationId: string,
	productId: string,
	input: {
		title: string;
		description: string;
		categoryId: string;
		priceCents: number;
		variants: Array<{ id: string; priceCents: number; weightGrams: number }>;
	},
): Promise<ActionResult<null>> {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"catalog:write",
		);

		await updateProductDetails(repositories, actor, organizationId, productId, {
			title: input.title,
			description: input.description,
			categoryId: input.categoryId,
		});

		for (const variant of input.variants) {
			await updateVariant(repositories, actor, organizationId, variant.id, {
				priceCents: variant.priceCents,
				weightGrams: variant.weightGrams,
			});
		}

		revalidatePath(`/${organizationId}/products`);
		revalidatePath(`/${organizationId}/products/${productId}`);
		return ok(null);
	} catch (error) {
		return fail(error, "No se pudo actualizar el producto.");
	}
}
