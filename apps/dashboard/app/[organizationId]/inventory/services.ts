import { listInventory } from "@repo/application";
import { requireBusinessAccess } from "@repo/auth/permissions";
import { headers } from "next/headers";
import { repositories } from "@/lib/repositories";
import { fail, ok } from "@/lib/result";

export async function getInventory(organizationId: string) {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"inventory:read",
		);

		return ok(await listInventory(repositories, actor, organizationId));
	} catch (error) {
		return fail(error, "Error al obtener el inventario.");
	}
}
