"use server";

import {
	collectOrderCash,
	handOverOrderCash,
	recordDeliveryAttempt,
	updateOrderStatus,
} from "@repo/application";
import { requirePlatformAdmin } from "@repo/auth/permissions";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { repositories } from "@/lib/repositories";
import { toErrorMessage } from "@/lib/result";

function backWithError(orderId: string, error: string): never {
	redirect(`/admin/orders/${orderId}?error=${encodeURIComponent(error)}`);
}

export async function updateStatusAction(formData: FormData) {
	const orderId = String(formData.get("orderId") ?? "");
	const status = String(formData.get("status") ?? "");
	const note = String(formData.get("note") ?? "").trim();

	if (!orderId || !status) {
		backWithError(orderId, "Faltan datos para actualizar el pedido.");
	}

	try {
		await updateOrderStatus(
			repositories,
			await requirePlatformAdmin(await headers()),
			{ orderId, status, note: note || null },
		);
	} catch (error) {
		backWithError(
			orderId,
			toErrorMessage(error, "No se pudo actualizar el estado del pedido."),
		);
	}

	revalidatePath("/admin/orders");
	revalidatePath(`/admin/orders/${orderId}`);
	redirect(`/admin/orders/${orderId}?ok=estado`);
}

export async function recordAttemptAction(formData: FormData) {
	const orderId = String(formData.get("orderId") ?? "");
	const category = String(formData.get("category") ?? "operations");
	const reason = String(formData.get("reason") ?? "").trim();
	const notes = String(formData.get("notes") ?? "").trim();
	const courierName = String(formData.get("courierName") ?? "").trim();

	if (!orderId || !reason) {
		backWithError(orderId, "Indica el motivo del intento fallido.");
	}

	try {
		await recordDeliveryAttempt(
			repositories,
			await requirePlatformAdmin(await headers()),
			{
				orderId,
				category,
				reason,
				notes: notes || null,
				courierName: courierName || null,
			},
		);
	} catch (error) {
		backWithError(
			orderId,
			toErrorMessage(error, "No se pudo registrar el intento de entrega."),
		);
	}

	revalidatePath(`/admin/orders/${orderId}`);
	redirect(`/admin/orders/${orderId}?ok=intento`);
}

export async function collectCashAction(formData: FormData) {
	const orderId = String(formData.get("orderId") ?? "");
	const notes = String(formData.get("notes") ?? "").trim();

	try {
		await collectOrderCash(
			repositories,
			await requirePlatformAdmin(await headers()),
			{ orderId, notes: notes || null },
		);
	} catch (error) {
		backWithError(
			orderId,
			toErrorMessage(error, "No se pudo registrar la cobranza."),
		);
	}

	revalidatePath(`/admin/orders/${orderId}`);
	redirect(`/admin/orders/${orderId}?ok=cobro`);
}

export async function handoverCashAction(formData: FormData) {
	const orderId = String(formData.get("orderId") ?? "");
	const notes = String(formData.get("notes") ?? "").trim();

	try {
		await handOverOrderCash(
			repositories,
			await requirePlatformAdmin(await headers()),
			{ orderId, notes: notes || null },
		);
	} catch (error) {
		backWithError(
			orderId,
			toErrorMessage(error, "No se pudo registrar la rendición del efectivo."),
		);
	}

	revalidatePath(`/admin/orders/${orderId}`);
	redirect(`/admin/orders/${orderId}?ok=rendicion`);
}
