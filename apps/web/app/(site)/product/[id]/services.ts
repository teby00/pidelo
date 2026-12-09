import {
	getStorefrontProduct,
	type StorefrontProductDetail,
} from "@repo/application";
import { createRepositories } from "@repo/db";
import { NotFoundError } from "@repo/domain";

export async function getProduct(
	id: string,
): Promise<{ data: StorefrontProductDetail | null; error: string | null }> {
	try {
		const product = await getStorefrontProduct(createRepositories(), id);
		return { data: product, error: null };
	} catch (error) {
		if (!(error instanceof NotFoundError)) {
			console.error(error);
		}
		return { data: null, error: "Producto no encontrado." };
	}
}
