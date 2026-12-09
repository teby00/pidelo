import { listStorefrontProducts } from "@repo/application";
import { createRepositories } from "@repo/db";

export async function search(searchValue: string) {
	return listStorefrontProducts(createRepositories(), {
		query: searchValue,
		limit: 60,
	});
}
