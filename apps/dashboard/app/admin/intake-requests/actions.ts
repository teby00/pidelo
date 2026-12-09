"use server";

import { reviewIntakeRequest } from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { repositories } from "@/lib/repositories";
import { toErrorMessage } from "@/lib/result";

function toQuantity(value: FormDataEntryValue | null): number {
	const parsed = Number.parseInt(String(value ?? "0"), 10);
	return Number.isFinite(parsed) ? parsed : 0;
}

export async function reviewIntakeRequestAction(formData: FormData) {
	const requestId = String(formData.get("requestId") ?? "");
	const lineIds = formData.getAll("lineId").map(String);

	if (!requestId || lineIds.length === 0) {
		redirect(
			`/admin/intake-requests?error=${encodeURIComponent("Solicitud inválida.")}`,
		);
	}

	const decisions = lineIds.map((lineId) => ({
		lineId,
		receivedQuantity: toQuantity(formData.get(`received-${lineId}`)),
		acceptedQuantity: toQuantity(formData.get(`accepted-${lineId}`)),
		rejectionReason:
			String(formData.get(`lineReason-${lineId}`) ?? "").trim() || null,
	}));

	let error: string | null = null;

	try {
		await reviewIntakeRequest(
			repositories,
			await requirePlatformAdmin(await headers()),
			requestId,
			{
				decisions,
				rejectionReason:
					String(formData.get("rejectionReason") ?? "").trim() || null,
			},
		);
	} catch (caught) {
		error = toErrorMessage(
			caught,
			"No se pudo registrar la recepción del ingreso.",
		);
	}

	if (error) {
		redirect(
			`/admin/intake-requests/${requestId}?error=${encodeURIComponent(error)}`,
		);
	}

	revalidatePath("/admin");
	revalidatePath("/admin/intake-requests");
	redirect("/admin/intake-requests?ok=1");
}
