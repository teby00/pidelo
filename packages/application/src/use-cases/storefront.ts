import { NotFoundError } from "@repo/domain";
import type {
	CategorySummary,
	Repositories,
	StorefrontFilters,
	StorefrontProductDetail,
	StorefrontProductSummary,
} from "../ports";

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 60;

/** Catálogo público: solo productos vendibles de negocios aprobados. */
export async function listStorefrontCategories(repositories: Repositories): Promise<CategorySummary[]> {
	return repositories.storefront.listCategories();
}

export async function listStorefrontProducts(
	repositories: Repositories,
	filters: StorefrontFilters = {},
): Promise<{ items: StorefrontProductSummary[]; total: number }> {
	const limit = Math.min(Math.max(filters.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
	const offset = Math.max(filters.offset ?? 0, 0);
	const query = filters.query?.trim() || null;
	const categoryId = filters.categoryId?.trim() || null;

	return repositories.storefront.listProducts({
		query,
		categoryId,
		limit,
		offset,
	});
}

export async function getStorefrontProduct(
	repositories: Repositories,
	productId: string,
): Promise<StorefrontProductDetail> {
	const product = await repositories.storefront.getProduct(productId);

	if (!product) {
		throw new NotFoundError("Producto no encontrado.");
	}

	return product;
}
