"use server";

import {
	completeWithdrawalRequest,
	prepareWithdrawalRequest,
} from "@repo/application";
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

function detailPath(requestId: string, error: string): string {
	return `/admin/withdrawal-requests/${requestId}?error=${encodeURIComponent(error)}`;
}

export async function prepareWithdrawalAction(formData: FormData) {
	const requestId = String(formData.get("requestId") ?? "");
	const lineIds = formData.getAll("lineId").map(String);

	if (!requestId || lineIds.length === 0) {
		redirect(
			`/admin/withdrawal-requests?error=${encodeURIComponent("Solicitud inválida.")}`,
		);
	}

	let error: string | null = null;

	try {
		await prepareWithdrawalRequest(
			repositories,
			await requirePlatformAdmin(await headers()),
			requestId,
			{
				decisions: lineIds.map((lineId) => ({
					lineId,
					preparedQuantity: toQuantity(formData.get(`prepared-${lineId}`)),
				})),
			},
		);
	} catch (caught) {
		error = toErrorMessage(caught, "No se pudo preparar el retiro.");
	}

	if (error) redirect(detailPath(requestId, error));

	revalidatePath("/admin");
	revalidatePath("/admin/withdrawal-requests");
	redirect(`/admin/withdrawal-requests/${requestId}`);
}

export async function completeWithdrawalAction(formData: FormData) {
	const requestId = String(formData.get("requestId") ?? "");
	const lineIds = formData.getAll("lineId").map(String);
	const receivedBy = String(formData.get("receivedBy") ?? "").trim();

	if (!requestId || lineIds.length === 0) {
		redirect(
			`/admin/withdrawal-requests?error=${encodeURIComponent("Solicitud inválida.")}`,
		);
	}

	let error: string | null = null;

	try {
		await completeWithdrawalRequest(
			repositories,
			await requirePlatformAdmin(await headers()),
			requestId,
			{
				receivedBy,
				decisions: lineIds.map((lineId) => ({
					lineId,
					withdrawnQuantity: toQuantity(formData.get(`withdrawn-${lineId}`)),
				})),
			},
		);
	} catch (caught) {
		error = toErrorMessage(
			caught,
			"No se pudo registrar la entrega del retiro.",
		);
	}

	if (error) redirect(detailPath(requestId, error));

	revalidatePath("/admin");
	revalidatePath("/admin/withdrawal-requests");
	redirect("/admin/withdrawal-requests?ok=1");
}
