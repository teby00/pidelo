import {
	getProduct,
	listCategories,
	listProducts,
	listVariants,
} from "@repo/application";
import { requireActor, requireBusinessAccess } from "@repo/auth/permissions";
import { headers } from "next/headers";
import { repositories } from "@/lib/repositories";
import { fail, ok } from "@/lib/result";

export async function getProducts(organizationId: string) {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"catalog:read",
		);

		return ok(await listProducts(repositories, actor, organizationId));
	} catch (error) {
		return fail(error, "Error al obtener los productos.");
	}
}

export async function getCategoriesForOrganization(organizationId: string) {
	try {
		await requireBusinessAccess(
			await headers(),
			organizationId,
			"catalog:read",
		);
		return ok(await listCategories(repositories));
	} catch (error) {
		return fail(error, "Error al obtener las categorías.");
	}
}

export async function getVariantsForOrganization(organizationId: string) {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"catalog:read",
		);

		return ok(await listVariants(repositories, actor, organizationId));
	} catch (error) {
		return fail(error, "Error al obtener las variantes.");
	}
}

export async function getProductForEdit(
	organizationId: string,
	productId: string,
) {
	try {
		const actor = await requireActor(await headers());
		return ok(await getProduct(repositories, actor, organizationId, productId));
	} catch (error) {
		return fail(error, "Error al obtener el producto.");
	}
}
