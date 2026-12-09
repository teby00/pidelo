import { listWithdrawalRequests } from "@repo/application";
import { requireBusinessAccess } from "@repo/auth/permissions";
import { headers } from "next/headers";
import { repositories } from "@/lib/repositories";
import { fail, ok } from "@/lib/result";

export async function getWithdrawalRequests(organizationId: string) {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"inventory:request_withdrawal",
		);

		return ok(
			await listWithdrawalRequests(repositories, actor, organizationId),
		);
	} catch (error) {
		return fail(error, "Error al obtener las solicitudes de retiro.");
	}
}
