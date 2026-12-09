import { NotFoundError, ValidationError } from "@repo/domain";
import type { ZodError } from "zod";
import { type Actor, assertOrganizationPermission } from "../actor";
import type { CreateProductInput, ProductDetail, ProductListItem, ProductVariantInput, Repositories } from "../ports";
import { createProductSchema, updateProductDetailsSchema, updateVariantSchema } from "../schemas";

function parseOrThrow<T>(parse: () => T): T {
	try {
		return parse();
	} catch (error) {
		const zodError = error as ZodError;
		const first = zodError.issues?.[0];
		throw new ValidationError(first?.message ?? "Los datos enviados no son válidos.");
	}
}

/** Valida que las variantes solo usen opciones declaradas en el producto. */
function assertVariantOptions(options: CreateProductInput["options"], variants: ProductVariantInput[]): void {
	const declared = new Set(options.flatMap((option) => option.values.map((value) => `${option.name}:${value}`)));

	for (const variant of variants) {
		for (const optionValue of variant.optionValues) {
			if (!declared.has(`${optionValue.option}:${optionValue.value}`)) {
				throw new ValidationError(
					`La variante usa la combinación "${optionValue.option}: ${optionValue.value}" que no está declarada en las opciones del producto.`,
				);
			}
		}
	}
}

export async function listCategories(
	repositories: Repositories,
): Promise<Awaited<ReturnType<Repositories["catalog"]["listCategories"]>>> {
	return repositories.catalog.listCategories();
}

export async function listVariants(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
): Promise<Awaited<ReturnType<Repositories["catalog"]["listVariantsByOrganization"]>>> {
	assertOrganizationPermission(actor, organizationId, "catalog:read");
	return repositories.catalog.listVariantsByOrganization(organizationId);
}

export async function listProducts(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
): Promise<ProductListItem[]> {
	assertOrganizationPermission(actor, organizationId, "catalog:read");
	return repositories.catalog.listProductsByOrganization(organizationId);
}

export async function getProduct(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	productId: string,
): Promise<ProductDetail> {
	assertOrganizationPermission(actor, organizationId, "catalog:read");

	const product = await repositories.catalog.getProduct(organizationId, productId);

	if (!product) {
		throw new NotFoundError("Producto no encontrado.");
	}

	return product;
}

export async function createProduct(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	rawInput: unknown,
): Promise<{ id: string }> {
	assertOrganizationPermission(actor, organizationId, "catalog:write");

	const input = parseOrThrow(() => createProductSchema.parse(rawInput));

	if (input.categoryId) {
		const exists = await repositories.catalog.categoryExists(input.categoryId);
		if (!exists) {
			throw new ValidationError("La categoría seleccionada no existe.");
		}
	}

	assertVariantOptions(input.options, input.variants);

	return repositories.catalog.createProduct({
		...input,
		organizationId,
	});
}

export async function updateProductDetails(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	productId: string,
	rawInput: unknown,
): Promise<void> {
	assertOrganizationPermission(actor, organizationId, "catalog:write");
	const input = parseOrThrow(() => updateProductDetailsSchema.parse(rawInput));

	if (input.categoryId) {
		const exists = await repositories.catalog.categoryExists(input.categoryId);
		if (!exists) {
			throw new ValidationError("La categoría seleccionada no existe.");
		}
	}

	await repositories.catalog.updateProductDetails({
		organizationId,
		productId,
		...input,
	});
}

export async function updateVariant(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	variantId: string,
	rawInput: unknown,
): Promise<void> {
	assertOrganizationPermission(actor, organizationId, "catalog:write");
	const input = parseOrThrow(() => updateVariantSchema.parse(rawInput));

	await repositories.catalog.updateVariant({
		organizationId,
		variantId,
		...input,
	});
}

export async function addVariant(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	productId: string,
	rawInput: unknown,
): Promise<{ id: string }> {
	assertOrganizationPermission(actor, organizationId, "catalog:write");
	const input = parseOrThrow(() => createProductSchema.shape.variants.removeDefault().element.parse(rawInput));

	return repositories.catalog.addVariant({
		organizationId,
		productId,
		variant: input,
	});
}

export async function removeVariant(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	variantId: string,
): Promise<void> {
	assertOrganizationPermission(actor, organizationId, "catalog:write");
	await repositories.catalog.removeVariant({ organizationId, variantId });
}

export async function softDeleteProduct(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	productId: string,
): Promise<{ hasStock: boolean }> {
	assertOrganizationPermission(actor, organizationId, "catalog:write");
	return repositories.catalog.softDeleteProduct({
		organizationId,
		productId,
	});
}

export async function restoreProduct(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	productId: string,
): Promise<void> {
	assertOrganizationPermission(actor, organizationId, "catalog:write");
	await repositories.catalog.restoreProduct({ organizationId, productId });
}
