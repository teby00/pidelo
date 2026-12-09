"use server";

import { createWithdrawalRequest } from "@repo/application";
import { requireBusinessAccess } from "@repo/auth/permissions";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { repositories } from "@/lib/repositories";
import { type ActionResult, fail, ok } from "@/lib/result";

export async function createWithdrawalRequestAction(
	organizationId: string,
	input: {
		notes: string | null;
		lines: Array<{ variantId: string; quantity: number }>;
	},
): Promise<ActionResult<{ id: string }>> {
	try {
		const { actor } = await requireBusinessAccess(
			await headers(),
			organizationId,
			"inventory:request_withdrawal",
		);

		const result = await createWithdrawalRequest(
			repositories,
			actor,
			organizationId,
			input,
		);

		revalidatePath(`/${organizationId}/withdrawal-requests`);
		return ok(result);
	} catch (error) {
		return fail(error, "No se pudo crear la solicitud de retiro.");
	}
}
