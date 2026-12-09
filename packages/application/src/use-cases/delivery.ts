import { ConflictError, ValidationError } from "@repo/domain";
import type { ZodError } from "zod";
import { type Actor, assertPlatformRole } from "../actor";
import type { DeliveryZoneSummary, DeliveryZoneView, Repositories } from "../ports";
import { createDeliveryRateSchema, createDeliveryZoneSchema } from "../schemas";

function parseOrThrow<T>(parse: () => T): T {
	try {
		return parse();
	} catch (error) {
		const zodError = error as ZodError;
		const first = zodError.issues?.[0];
		throw new ValidationError(first?.message ?? "Los datos enviados no son válidos.");
	}
}

export async function listActiveDeliveryZones(repositories: Repositories): Promise<DeliveryZoneView[]> {
	return repositories.deliveryZones.listActive();
}

export async function listDeliveryZones(repositories: Repositories, actor: Actor): Promise<DeliveryZoneSummary[]> {
	assertPlatformRole(actor);
	return repositories.deliveryZones.listAll();
}

export async function getDeliveryZone(
	repositories: Repositories,
	actor: Actor,
	zoneId: string,
): Promise<DeliveryZoneView | null> {
	assertPlatformRole(actor);
	return repositories.deliveryZones.getDetail(zoneId);
}

export async function createDeliveryZone(
	repositories: Repositories,
	actor: Actor,
	rawInput: unknown,
): Promise<{ id: string }> {
	assertPlatformRole(actor);
	const input = parseOrThrow(() => createDeliveryZoneSchema.parse(rawInput));
	return repositories.deliveryZones.createZone({ name: input.name });
}

export async function setDeliveryZoneActive(
	repositories: Repositories,
	actor: Actor,
	zoneId: string,
	active: boolean,
): Promise<void> {
	assertPlatformRole(actor);
	await repositories.deliveryZones.setZoneActive({ zoneId, active });
}

export async function createDeliveryRate(
	repositories: Repositories,
	actor: Actor,
	rawInput: unknown,
): Promise<{ id: string }> {
	assertPlatformRole(actor);
	const input = parseOrThrow(() => createDeliveryRateSchema.parse(rawInput));

	const zone = await repositories.deliveryZones.getDetail(input.zoneId);

	if (!zone) {
		throw new ConflictError("La zona de entrega no existe.");
	}

	const activeRates = zone.rates.filter((rate) => rate.active);
	const overlaps = activeRates.some((rate) => {
		const sameStart = rate.minWeightGrams === input.minWeightGrams;
		const sameEnd =
			(rate.maxWeightGrams ?? Number.POSITIVE_INFINITY) === (input.maxWeightGrams ?? Number.POSITIVE_INFINITY);
		return sameStart && sameEnd;
	});

	if (overlaps) {
		throw new ConflictError("Ya existe una tarifa activa con ese mismo rango de peso para la zona.");
	}

	return repositories.deliveryZones.createRate(input);
}

export async function deactivateDeliveryRate(repositories: Repositories, actor: Actor, rateId: string): Promise<void> {
	assertPlatformRole(actor);
	await repositories.deliveryZones.deactivateRate({ rateId });
}
