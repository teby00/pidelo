import {
	getOrganizationOrder as getOrganizationOrderUseCase,
	listOrganizationOrders as listOrganizationOrdersUseCase,
} from "@repo/application";
import { requireBusinessAccess } from "@repo/auth/permissions";
import { headers } from "next/headers";
import { repositories } from "@/lib/repositories";
import { fail, ok } from "@/lib/result";

export async function getOrganizationOrders(organizationId: string) {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"sales:read",
		);
		return ok(
			await listOrganizationOrdersUseCase(repositories, actor, organizationId),
		);
	} catch (error) {
		return fail(error, "Error al obtener los pedidos.");
	}
}

export async function getOrganizationOrder(
	organizationId: string,
	orderId: string,
) {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"sales:read",
		);
		return ok(
			await getOrganizationOrderUseCase(
				repositories,
				actor,
				organizationId,
				orderId,
			),
		);
	} catch (error) {
		return fail(error, "Error al obtener el pedido.");
	}
}
