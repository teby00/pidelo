import type { Repositories } from "@repo/application";
import { cartRepository } from "./cart";
import { catalogRepository } from "./catalog";
import { intakeRequestRepository } from "./intake-requests";
import { inventoryRepository } from "./inventory";
import { storefrontRepository } from "./storefront";
import { withdrawalRequestRepository } from "./withdrawal-requests";

export { cartRepository } from "./cart";
export { catalogRepository } from "./catalog";
export { intakeRequestRepository } from "./intake-requests";
export { inventoryRepository } from "./inventory";
export * from "./inventory-store";
export { storefrontRepository } from "./storefront";
export { withdrawalRequestRepository } from "./withdrawal-requests";

/**
 * Composición de adaptadores de persistencia. La capa de presentación inyecta
 * este objeto en los casos de uso de `@repo/application`.
 */
export function createRepositories(): Repositories {
	return {
		catalog: catalogRepository,
		inventory: inventoryRepository,
		intakeRequests: intakeRequestRepository,
		withdrawalRequests: withdrawalRequestRepository,
		storefront: storefrontRepository,
		cart: cartRepository,
	};
}
