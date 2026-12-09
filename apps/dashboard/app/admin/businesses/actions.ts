"use server";

import { reviewBusinessApplication } from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { repositories } from "@/lib/repositories";
import { toErrorMessage } from "@/lib/result";

function backWithError(error: string): never {
	redirect(`/admin/businesses?error=${encodeURIComponent(error)}`);
}

async function review(
	businessId: string,
	approved: boolean,
	reason: string | null,
) {
	try {
		await reviewBusinessApplication(
			repositories,
			await requirePlatformAdmin(await headers()),
			businessId,
			{ approved, rejectionReason: reason },
		);
	} catch (error) {
		backWithError(
			toErrorMessage(error, "No se pudo revisar la solicitud del negocio."),
		);
	}

	revalidatePath("/admin");
	revalidatePath("/admin/businesses");
	redirect(`/admin/businesses?ok=${approved ? "aprobado" : "rechazado"}`);
}

export async function approveBusinessAction(formData: FormData) {
	const businessId = String(formData.get("businessId") ?? "");

	if (!businessId) {
		backWithError("Falta el identificador del negocio.");
	}

	await review(businessId, true, null);
}

export async function rejectBusinessAction(formData: FormData) {
	const businessId = String(formData.get("businessId") ?? "");
	const reason = String(formData.get("reason") ?? "").trim();

	if (!businessId) {
		backWithError("Falta el identificador del negocio.");
	}

	if (!reason) {
		backWithError("Indica el motivo del rechazo.");
	}

	await review(businessId, false, reason);
}
