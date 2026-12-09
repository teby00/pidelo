"use server";

import { createIntakeRequest } from "@repo/application";
import { requireBusinessAccess } from "@repo/auth/permissions";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { repositories } from "@/lib/repositories";
import { type ActionResult, fail, ok } from "@/lib/result";

export async function createIntakeRequestAction(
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
			"inventory:request_intake",
		);

		const result = await createIntakeRequest(
			repositories,
			actor,
			organizationId,
			input,
		);

		revalidatePath(`/${organizationId}/intake-requests`);
		return ok(result);
	} catch (error) {
		return fail(error, "No se pudo crear la solicitud de ingreso.");
	}
}
