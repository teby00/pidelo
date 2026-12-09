"use server";

import { createSettlement, markSettlementPaid } from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { repositories } from "@/lib/repositories";
import { toErrorMessage } from "@/lib/result";

function backWithError(error: string): never {
	redirect(`/admin/settlements?error=${encodeURIComponent(error)}`);
}

export async function createSettlementAction(formData: FormData) {
	const organizationId = String(formData.get("organizationId") ?? "");
	const notes = String(formData.get("notes") ?? "").trim();

	if (!organizationId) {
		backWithError("Falta el negocio a liquidar.");
	}

	try {
		await createSettlement(
			repositories,
			await requirePlatformAdmin(await headers()),
			{ organizationId, notes: notes || null },
		);
	} catch (error) {
		backWithError(toErrorMessage(error, "No se pudo crear la liquidación."));
	}

	revalidatePath("/admin/settlements");
	redirect("/admin/settlements?ok=liquidacion");
}

export async function markSettlementPaidAction(formData: FormData) {
	const settlementId = String(formData.get("settlementId") ?? "");

	if (!settlementId) {
		backWithError("Falta el identificador de la liquidación.");
	}

	try {
		await markSettlementPaid(
			repositories,
			await requirePlatformAdmin(await headers()),
			settlementId,
		);
	} catch (error) {
		backWithError(toErrorMessage(error, "No se pudo marcar como pagada."));
	}

	revalidatePath("/admin/settlements");
	redirect("/admin/settlements?ok=pagada");
}
