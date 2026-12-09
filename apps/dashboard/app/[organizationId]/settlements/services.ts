import {
	getPayableSettlement,
	listOrganizationSettlements,
} from "@repo/application";
import { requireBusinessAccess } from "@repo/auth/permissions";
import { headers } from "next/headers";
import { repositories } from "@/lib/repositories";
import { fail, ok } from "@/lib/result";

export async function getSettlements(organizationId: string) {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"sales:read",
		);

		const [payable, history] = await Promise.all([
			getPayableSettlement(repositories, actor, organizationId),
			listOrganizationSettlements(repositories, actor, organizationId),
		]);

		return ok({ payable, history });
	} catch (error) {
		return fail(error, "Error al obtener las liquidaciones.");
	}
}
