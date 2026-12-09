import type { Repositories } from "@repo/application";
import { businessRepository } from "./business";
import { cartRepository } from "./cart";
import { catalogRepository } from "./catalog";
import { deliveryZoneRepository } from "./delivery";
import { intakeRequestRepository } from "./intake-requests";
import { inventoryRepository } from "./inventory";
import { orderRepository } from "./orders";
import { settlementRepository } from "./settlements";
import { storefrontRepository } from "./storefront";
import { withdrawalRequestRepository } from "./withdrawal-requests";

export { businessRepository } from "./business";
export { cartRepository } from "./cart";
export { catalogRepository } from "./catalog";
export { deliveryZoneRepository } from "./delivery";
export { intakeRequestRepository } from "./intake-requests";
export { inventoryRepository } from "./inventory";
export * from "./inventory-store";
export { orderRepository } from "./orders";
export { settlementRepository } from "./settlements";
export { storefrontRepository } from "./storefront";
export { withdrawalRequestRepository } from "./withdrawal-requests";

/**
 * Composición de adaptadores de persistencia. La capa de presentación inyecta
 * este objeto en los casos de uso de `@repo/application`.
 */
export function createRepositories(): Repositories {
	return {
		business: businessRepository,
		catalog: catalogRepository,
		inventory: inventoryRepository,
		intakeRequests: intakeRequestRepository,
		withdrawalRequests: withdrawalRequestRepository,
		storefront: storefrontRepository,
		cart: cartRepository,
		deliveryZones: deliveryZoneRepository,
		orders: orderRepository,
		settlements: settlementRepository,
	};
}
