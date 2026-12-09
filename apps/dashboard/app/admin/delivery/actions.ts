"use server";

import {
	createDeliveryRate,
	createDeliveryZone,
	deactivateDeliveryRate,
	setDeliveryZoneActive,
} from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { repositories } from "@/lib/repositories";
import { toErrorMessage } from "@/lib/result";

function backWithError(error: string): never {
	redirect(`/admin/delivery?error=${encodeURIComponent(error)}`);
}

export async function createZoneAction(formData: FormData) {
	const name = String(formData.get("name") ?? "").trim();

	if (!name) {
		backWithError("Indica el nombre de la zona.");
	}

	try {
		await createDeliveryZone(
			repositories,
			await requirePlatformAdmin(await headers()),
			{ name },
		);
	} catch (error) {
		backWithError(
			toErrorMessage(error, "No se pudo crear la zona de entrega."),
		);
	}

	revalidatePath("/admin/delivery");
	redirect("/admin/delivery?ok=zona");
}

export async function toggleZoneAction(formData: FormData) {
	const zoneId = String(formData.get("zoneId") ?? "");
	const active = String(formData.get("active") ?? "") === "true";

	if (!zoneId) {
		backWithError("Falta el identificador de la zona.");
	}

	try {
		await setDeliveryZoneActive(
			repositories,
			await requirePlatformAdmin(await headers()),
			zoneId,
			active,
		);
	} catch (error) {
		backWithError(toErrorMessage(error, "No se pudo actualizar la zona."));
	}

	revalidatePath("/admin/delivery");
	redirect("/admin/delivery?ok=zona");
}

export async function createRateAction(formData: FormData) {
	const zoneId = String(formData.get("zoneId") ?? "");
	const minWeightKg = Number(formData.get("minWeightKg") ?? 0);
	const maxWeightKgRaw = String(formData.get("maxWeightKg") ?? "").trim();
	const fee = Number(formData.get("fee") ?? 0);

	if (!zoneId) {
		backWithError("Falta el identificador de la zona.");
	}

	try {
		await createDeliveryRate(
			repositories,
			await requirePlatformAdmin(await headers()),
			{
				zoneId,
				minWeightGrams: Math.round(minWeightKg * 1000),
				maxWeightGrams: maxWeightKgRaw
					? Math.round(Number(maxWeightKgRaw) * 1000)
					: null,
				feeCents: Math.round(fee * 100),
			},
		);
	} catch (error) {
		backWithError(toErrorMessage(error, "No se pudo crear la tarifa."));
	}

	revalidatePath("/admin/delivery");
	redirect("/admin/delivery?ok=tarifa");
}

export async function deactivateRateAction(formData: FormData) {
	const rateId = String(formData.get("rateId") ?? "");

	if (!rateId) {
		backWithError("Falta el identificador de la tarifa.");
	}

	try {
		await deactivateDeliveryRate(
			repositories,
			await requirePlatformAdmin(await headers()),
			rateId,
		);
	} catch (error) {
		backWithError(toErrorMessage(error, "No se pudo desactivar la tarifa."));
	}

	revalidatePath("/admin/delivery");
	redirect("/admin/delivery?ok=tarifa");
}
