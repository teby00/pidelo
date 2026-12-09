import type {
	DeliveryRateView,
	DeliveryZoneRepository,
	DeliveryZoneView,
} from "@repo/application";
import { ConflictError, NotFoundError } from "@repo/domain";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "../client";
import { deliveryRates, deliveryZones } from "../schema";

function toRateView(row: {
	id: string;
	minWeightGrams: number;
	maxWeightGrams: number | null;
	feeCents: number;
	active: boolean;
	validFrom: Date;
}): DeliveryRateView {
	return {
		id: row.id,
		minWeightGrams: row.minWeightGrams,
		maxWeightGrams: row.maxWeightGrams,
		feeCents: row.feeCents,
		active: row.active,
		validFrom: row.validFrom,
	};
}

export const deliveryZoneRepository: DeliveryZoneRepository = {
	async listActive(): Promise<DeliveryZoneView[]> {
		const zones = await db
			.select({
				id: deliveryZones.id,
				name: deliveryZones.name,
				active: deliveryZones.active,
			})
			.from(deliveryZones)
			.where(eq(deliveryZones.active, true))
			.orderBy(asc(deliveryZones.name));

		const rates = await db
			.select({
				id: deliveryRates.id,
				zoneId: deliveryRates.zoneId,
				minWeightGrams: deliveryRates.minWeightGrams,
				maxWeightGrams: deliveryRates.maxWeightGrams,
				feeCents: deliveryRates.feeCents,
				active: deliveryRates.active,
				validFrom: deliveryRates.validFrom,
			})
			.from(deliveryRates)
			.where(eq(deliveryRates.active, true))
			.orderBy(asc(deliveryRates.minWeightGrams));

		return zones.map((zone) => ({
			...zone,
			rates: rates.filter((rate) => rate.zoneId === zone.id).map(toRateView),
		}));
	},

	async listAll() {
		const zones = await db
			.select({
				id: deliveryZones.id,
				name: deliveryZones.name,
				active: deliveryZones.active,
				ratesCount: sql<number>`(
					select count(*)::int from delivery_rates dr
					where dr.zone_id = ${deliveryZones.id} and dr.active = true
				)`,
			})
			.from(deliveryZones)
			.orderBy(asc(deliveryZones.name));

		return zones;
	},

	async getDetail(zoneId) {
		const [zone] = await db
			.select({
				id: deliveryZones.id,
				name: deliveryZones.name,
				active: deliveryZones.active,
			})
			.from(deliveryZones)
			.where(eq(deliveryZones.id, zoneId))
			.limit(1);

		if (!zone) return null;

		const rates = await db
			.select({
				id: deliveryRates.id,
				minWeightGrams: deliveryRates.minWeightGrams,
				maxWeightGrams: deliveryRates.maxWeightGrams,
				feeCents: deliveryRates.feeCents,
				active: deliveryRates.active,
				validFrom: deliveryRates.validFrom,
			})
			.from(deliveryRates)
			.where(eq(deliveryRates.zoneId, zoneId))
			.orderBy(asc(deliveryRates.minWeightGrams));

		return { ...zone, rates: rates.map(toRateView) };
	},

	async createZone(input) {
		try {
			const [created] = await db
				.insert(deliveryZones)
				.values({ name: input.name })
				.returning({ id: deliveryZones.id });

			if (!created) {
				throw new Error("No se pudo crear la zona de entrega.");
			}

			return { id: created.id };
		} catch (error) {
			if (error instanceof Error && error.message.includes("duplicate")) {
				throw new ConflictError(
					"Ya existe una zona de entrega con ese nombre.",
				);
			}
			throw error;
		}
	},

	async setZoneActive(input) {
		await db
			.update(deliveryZones)
			.set({ active: input.active })
			.where(eq(deliveryZones.id, input.zoneId));
	},

	async createRate(input) {
		const [created] = await db
			.insert(deliveryRates)
			.values({
				zoneId: input.zoneId,
				minWeightGrams: input.minWeightGrams,
				maxWeightGrams: input.maxWeightGrams,
				feeCents: input.feeCents,
			})
			.returning({ id: deliveryRates.id });

		if (!created) {
			throw new Error("No se pudo crear la tarifa de entrega.");
		}

		return { id: created.id };
	},

	async deactivateRate(input) {
		const [row] = await db
			.select({ id: deliveryRates.id })
			.from(deliveryRates)
			.where(eq(deliveryRates.id, input.rateId))
			.limit(1);

		if (!row) {
			throw new NotFoundError("La tarifa de entrega no existe.");
		}

		await db
			.update(deliveryRates)
			.set({ active: false })
			.where(eq(deliveryRates.id, input.rateId));
	},
};
