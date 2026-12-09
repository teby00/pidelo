import type {
	DeliveryAttemptView,
	OrderCashCollectionView,
	OrderCashHandoverView,
	OrderDetail,
	OrderItemView,
	OrderRepository,
	OrderStatusHistoryView,
	OrderSummary,
} from "@repo/application";
import {
	ConflictError,
	calculateCommission,
	calculateOrderTotals,
	NotFoundError,
	resolveDeliveryRate,
	totalWeightGrams,
} from "@repo/domain";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { type DrizzleTransaction, db } from "../client";
import { createId } from "../cuid2";
import {
	business,
	cart,
	cartItems,
	cashCollections,
	cashHandovers,
	customerWarnings,
	deliveryAttempts,
	deliveryRates,
	deliveryZones,
	inventoryItems,
	inventoryMovements,
	inventoryReservations,
	orderItems,
	orderStatusHistory,
	orders,
	organization,
	products,
	variants,
} from "../schema";

const organizationNamesSql = sql<string[]>`coalesce((
	select array_agg(distinct org.name)
	from order_items oi
	inner join organization org on org.id = oi.organization_id
	where oi.order_id = "orders"."id"
), '{}'::text[])`;

const itemsCountSql = sql<number>`(
	select count(*)::int from order_items oi where oi.order_id = "orders"."id"
)`;

const summaryColumns = {
	id: orders.id,
	status: orders.status,
	cashStatus: orders.cashStatus,
	currency: orders.currency,
	subtotalCents: orders.subtotalCents,
	deliveryFeeCents: orders.deliveryFeeCents,
	totalCents: orders.totalCents,
	totalWeightGrams: orders.totalWeightGrams,
	deliveryZoneName: orders.deliveryZoneName,
	deliveryAddress: orders.deliveryAddress,
	recipientName: orders.recipientName,
	recipientPhone: orders.recipientPhone,
	confirmedAt: orders.confirmedAt,
	createdAt: orders.createdAt,
	itemsCount: itemsCountSql,
	organizationNames: organizationNamesSql,
};

function normalizeLabels(value: string[] | string | null): string[] {
	if (Array.isArray(value)) return value;
	if (typeof value === "string" && value.length > 0) {
		return value
			.replace(/^\{|\}$/g, "")
			.split(",")
			.filter(Boolean);
	}
	return [];
}

function toSummary(
	row: {
		itemsCount: number;
		organizationNames: string[] | string;
		currency: string;
	} & Omit<OrderSummary, "currency" | "itemsCount" | "organizationNames">,
): OrderSummary {
	return {
		...row,
		currency: "CUP",
		organizationNames: normalizeLabels(row.organizationNames),
	};
}

async function loadDetail(orderId: string): Promise<OrderDetail | null> {
	const [row] = await db
		.select({
			...summaryColumns,
			customerUserId: orders.customerUserId,
			deliveryZoneId: orders.deliveryZoneId,
			deliveryNotes: orders.deliveryNotes,
			courierName: orders.courierName,
			commissionBasisPoints: orders.commissionBasisPoints,
			commissionCents: orders.commissionCents,
			businessNetCents: orders.businessNetCents,
			preparedAt: orders.preparedAt,
			dispatchedAt: orders.dispatchedAt,
			deliveredAt: orders.deliveredAt,
			completedAt: orders.completedAt,
			cancelledAt: orders.cancelledAt,
			cancelledReason: orders.cancelledReason,
		})
		.from(orders)
		.where(eq(orders.id, orderId))
		.limit(1);

	if (!row) return null;

	const itemRows = await db
		.select({
			id: orderItems.id,
			organizationId: orderItems.organizationId,
			productId: orderItems.productId,
			variantId: orderItems.variantId,
			productTitle: orderItems.productTitle,
			variantSku: orderItems.variantSku,
			unitPriceCents: orderItems.unitPriceCents,
			weightGrams: orderItems.weightGrams,
			quantity: orderItems.quantity,
			lineGrossCents: orderItems.lineGrossCents,
			commissionBasisPoints: orderItems.commissionBasisPoints,
			commissionCents: orderItems.commissionCents,
			lineNetCents: orderItems.lineNetCents,
			imageUrl: sql<string | null>`(
				select img.url from images img
				where img.product_id = ${orderItems.productId}
				order by img.position asc limit 1
			)`,
			optionLabels: sql<string[]>`coalesce((
				select array_agg(ov.value order by o.position)
				from variant_option_values vov
				inner join option_values ov on ov.id = vov.option_values_id
				inner join options o on o.id = ov.option_id
				where vov.variant_id = ${orderItems.variantId}
			), '{}'::text[])`,
		})
		.from(orderItems)
		.where(eq(orderItems.orderId, orderId))
		.orderBy(asc(orderItems.createdAt));

	const history = await db
		.select({
			id: orderStatusHistory.id,
			status: orderStatusHistory.status,
			note: orderStatusHistory.note,
			createdAt: orderStatusHistory.createdAt,
		})
		.from(orderStatusHistory)
		.where(eq(orderStatusHistory.orderId, orderId))
		.orderBy(asc(orderStatusHistory.createdAt));

	const attempts = await db
		.select({
			id: deliveryAttempts.id,
			attemptNumber: deliveryAttempts.attemptNumber,
			category: deliveryAttempts.category,
			reason: deliveryAttempts.reason,
			notes: deliveryAttempts.notes,
			courierName: deliveryAttempts.courierName,
			createdAt: deliveryAttempts.createdAt,
		})
		.from(deliveryAttempts)
		.where(eq(deliveryAttempts.orderId, orderId))
		.orderBy(asc(deliveryAttempts.attemptNumber));

	const [collection] = await db
		.select({
			amountCents: cashCollections.amountCents,
			collectedAt: cashCollections.collectedAt,
			notes: cashCollections.notes,
		})
		.from(cashCollections)
		.where(eq(cashCollections.orderId, orderId))
		.limit(1);

	const [handover] = await db
		.select({
			amountCents: cashHandovers.amountCents,
			handedAt: cashHandovers.handedAt,
			notes: cashHandovers.notes,
		})
		.from(cashHandovers)
		.where(eq(cashHandovers.orderId, orderId))
		.orderBy(desc(cashHandovers.handedAt))
		.limit(1);

	return {
		...toSummary(row),
		customerUserId: row.customerUserId,
		deliveryZoneId: row.deliveryZoneId,
		deliveryNotes: row.deliveryNotes,
		courierName: row.courierName,
		commissionBasisPoints: row.commissionBasisPoints,
		commissionCents: row.commissionCents,
		businessNetCents: row.businessNetCents,
		preparedAt: row.preparedAt,
		dispatchedAt: row.dispatchedAt,
		deliveredAt: row.deliveredAt,
		completedAt: row.completedAt,
		cancelledAt: row.cancelledAt,
		cancelledReason: row.cancelledReason,
		items: itemRows.map(
			(item): OrderItemView => ({
				...item,
				optionLabels: normalizeLabels(item.optionLabels),
			}),
		),
		history: history as OrderStatusHistoryView[],
		attempts: attempts as DeliveryAttemptView[],
		cashCollection: (collection ?? null) as OrderCashCollectionView | null,
		cashHandover: (handover ?? null) as OrderCashHandoverView | null,
	};
}

async function reserveVariant(
	tx: DrizzleTransaction,
	input: {
		orderId: string;
		userId: string;
		organizationId: string;
		variantId: string;
		quantity: number;
	},
): Promise<void> {
	const rows = await tx
		.select({
			id: inventoryItems.id,
			warehouseId: inventoryItems.warehouseId,
			quantityOnHand: inventoryItems.quantityOnHand,
			quantityReserved: inventoryItems.quantityReserved,
		})
		.from(inventoryItems)
		.where(
			and(
				eq(inventoryItems.variantId, input.variantId),
				eq(inventoryItems.organizationId, input.organizationId),
			),
		)
		.orderBy(desc(inventoryItems.quantityOnHand))
		.for("update");

	let remaining = input.quantity;

	for (const row of rows) {
		if (remaining === 0) break;
		const available = Math.max(0, row.quantityOnHand - row.quantityReserved);
		if (available === 0) continue;

		const take = Math.min(available, remaining);
		remaining -= take;

		await tx
			.update(inventoryItems)
			.set({ quantityReserved: row.quantityReserved + take })
			.where(eq(inventoryItems.id, row.id));

		await tx.insert(inventoryReservations).values({
			orderId: input.orderId,
			warehouseId: row.warehouseId,
			organizationId: input.organizationId,
			variantId: input.variantId,
			quantity: take,
			status: "active",
		});

		await tx.insert(inventoryMovements).values({
			inventoryItemId: row.id,
			warehouseId: row.warehouseId,
			organizationId: input.organizationId,
			variantId: input.variantId,
			type: "reservation",
			quantity: take,
			reason: "Reserva de inventario por pedido confirmado.",
			orderId: input.orderId,
			createdByUserId: input.userId,
		});
	}

	if (remaining > 0) {
		throw new ConflictError(
			"No hay inventario suficiente para completar uno de los productos del carrito.",
		);
	}
}

function isActiveReservationStatus(status: string): boolean {
	return status === "active";
}

async function consumeReservations(
	tx: DrizzleTransaction,
	orderId: string,
	actorUserId: string,
): Promise<void> {
	const reservations = await tx
		.select({
			id: inventoryReservations.id,
			warehouseId: inventoryReservations.warehouseId,
			organizationId: inventoryReservations.organizationId,
			variantId: inventoryReservations.variantId,
			quantity: inventoryReservations.quantity,
			status: inventoryReservations.status,
		})
		.from(inventoryReservations)
		.where(eq(inventoryReservations.orderId, orderId))
		.for("update");

	for (const reservation of reservations) {
		if (!isActiveReservationStatus(reservation.status)) continue;

		const [item] = await tx
			.select({
				id: inventoryItems.id,
				quantityOnHand: inventoryItems.quantityOnHand,
				quantityReserved: inventoryItems.quantityReserved,
			})
			.from(inventoryItems)
			.where(
				and(
					eq(inventoryItems.warehouseId, reservation.warehouseId),
					eq(inventoryItems.organizationId, reservation.organizationId),
					eq(inventoryItems.variantId, reservation.variantId),
				),
			)
			.for("update")
			.limit(1);

		if (!item) continue;

		await tx
			.update(inventoryItems)
			.set({
				quantityOnHand: Math.max(0, item.quantityOnHand - reservation.quantity),
				quantityReserved: Math.max(
					0,
					item.quantityReserved - reservation.quantity,
				),
			})
			.where(eq(inventoryItems.id, item.id));

		await tx
			.update(inventoryReservations)
			.set({ status: "consumed" })
			.where(eq(inventoryReservations.id, reservation.id));

		await tx.insert(inventoryMovements).values({
			inventoryItemId: item.id,
			warehouseId: reservation.warehouseId,
			organizationId: reservation.organizationId,
			variantId: reservation.variantId,
			type: "dispatch",
			quantity: reservation.quantity,
			reason: "Salida de inventario por pedido entregado.",
			orderId,
			createdByUserId: actorUserId,
		});
	}
}

async function releaseReservations(
	tx: DrizzleTransaction,
	orderId: string,
	actorUserId: string,
): Promise<void> {
	const reservations = await tx
		.select({
			id: inventoryReservations.id,
			warehouseId: inventoryReservations.warehouseId,
			organizationId: inventoryReservations.organizationId,
			variantId: inventoryReservations.variantId,
			quantity: inventoryReservations.quantity,
			status: inventoryReservations.status,
		})
		.from(inventoryReservations)
		.where(eq(inventoryReservations.orderId, orderId))
		.for("update");

	for (const reservation of reservations) {
		if (!isActiveReservationStatus(reservation.status)) continue;

		const [item] = await tx
			.select({
				id: inventoryItems.id,
				quantityReserved: inventoryItems.quantityReserved,
			})
			.from(inventoryItems)
			.where(
				and(
					eq(inventoryItems.warehouseId, reservation.warehouseId),
					eq(inventoryItems.organizationId, reservation.organizationId),
					eq(inventoryItems.variantId, reservation.variantId),
				),
			)
			.for("update")
			.limit(1);

		if (item) {
			await tx
				.update(inventoryItems)
				.set({
					quantityReserved: Math.max(
						0,
						item.quantityReserved - reservation.quantity,
					),
				})
				.where(eq(inventoryItems.id, item.id));

			await tx.insert(inventoryMovements).values({
				inventoryItemId: item.id,
				warehouseId: reservation.warehouseId,
				organizationId: reservation.organizationId,
				variantId: reservation.variantId,
				type: "reservation_release",
				quantity: reservation.quantity,
				reason: "Liberación de inventario por pedido cancelado.",
				orderId,
				createdByUserId: actorUserId,
			});
		}

		await tx
			.update(inventoryReservations)
			.set({ status: "released", releasedAt: new Date() })
			.where(eq(inventoryReservations.id, reservation.id));
	}
}

export const orderRepository: OrderRepository = {
	async createFromCart(input) {
		return db.transaction(async (tx) => {
			const lines = await tx
				.select({
					variantId: variants.id,
					productId: products.id,
					organizationId: products.organizationId,
					productTitle: products.title,
					productSku: variants.sku,
					unitPriceCents: variants.priceCents,
					weightGrams: variants.weightGrams,
					quantity: cartItems.quantity,
					productDeletedAt: products.deletedAt,
					businessStatus: business.status,
					availableStock: sql<number>`coalesce((
						select sum(greatest(
							coalesce(inv.quantity_on_hand, 0) - coalesce(inv.quantity_reserved, 0),
							0
						))
						from inventory_items inv
						where inv.variant_id = ${variants.id}
							and inv.organization_id = ${products.organizationId}
					), 0)::int`,
				})
				.from(cartItems)
				.innerJoin(cart, eq(cartItems.cartId, cart.id))
				.innerJoin(variants, eq(cartItems.variantId, variants.id))
				.innerJoin(products, eq(variants.productId, products.id))
				.leftJoin(
					business,
					eq(business.organizationId, products.organizationId),
				)
				.where(eq(cart.userId, input.userId))
				.orderBy(asc(cartItems.createdAt))
				.for("update", { of: cartItems });

			if (lines.length === 0) {
				throw new ConflictError("Tu carrito está vacío.");
			}

			for (const line of lines) {
				if (line.productDeletedAt) {
					throw new ConflictError(
						"Uno de los productos del carrito ya no está disponible.",
					);
				}
				if (line.businessStatus !== "approved") {
					throw new ConflictError(
						"Uno de los negocios del carrito no está aprobado para vender.",
					);
				}
				if (line.availableStock < line.quantity) {
					throw new ConflictError(
						`Solo quedan ${line.availableStock} unidades de "${line.productTitle}".`,
					);
				}
			}

			const [zone] = await tx
				.select({
					id: deliveryZones.id,
					name: deliveryZones.name,
					active: deliveryZones.active,
				})
				.from(deliveryZones)
				.where(eq(deliveryZones.id, input.zoneId))
				.limit(1);

			if (!zone || !zone.active) {
				throw new NotFoundError(
					"La zona de entrega seleccionada no está disponible.",
				);
			}

			const rates = await tx
				.select({
					minWeightGrams: deliveryRates.minWeightGrams,
					maxWeightGrams: deliveryRates.maxWeightGrams,
					feeCents: deliveryRates.feeCents,
				})
				.from(deliveryRates)
				.where(
					and(
						eq(deliveryRates.zoneId, input.zoneId),
						eq(deliveryRates.active, true),
					),
				)
				.orderBy(asc(deliveryRates.minWeightGrams));

			const weight = totalWeightGrams(
				lines.map((line) => ({
					weightGrams: line.weightGrams,
					quantity: line.quantity,
				})),
			);

			const rate = resolveDeliveryRate(rates, weight);

			if (!rate) {
				throw new ConflictError(
					"No hay una tarifa de entrega configurada para el peso de tu compra en esa zona.",
				);
			}

			const subtotalCents = lines.reduce(
				(total, line) => total + line.unitPriceCents * line.quantity,
				0,
			);

			const totals = calculateOrderTotals({
				subtotalCents,
				deliveryFeeCents: rate.feeCents,
			});

			const orderId = createId();
			const confirmedAt = new Date();

			await tx.insert(orders).values({
				id: orderId,
				customerUserId: input.userId,
				status: "confirmed",
				cashStatus: "awaiting_collection",
				currency: "CUP",
				subtotalCents: totals.subtotalCents,
				deliveryFeeCents: totals.deliveryFeeCents,
				totalCents: totals.totalCents,
				totalWeightGrams: weight,
				deliveryZoneId: zone.id,
				deliveryZoneName: zone.name,
				deliveryAddress: input.address,
				deliveryNotes: input.notes,
				recipientName: input.recipientName,
				recipientPhone: input.recipientPhone,
				confirmedAt,
			});

			let orderCommission = 0;
			let orderNet = 0;

			for (const line of lines) {
				const lineGross = line.unitPriceCents * line.quantity;
				const commission = calculateCommission(lineGross);
				orderCommission += commission.commissionCents;
				orderNet += commission.netCents;

				await tx.insert(orderItems).values({
					orderId,
					organizationId: line.organizationId,
					productId: line.productId,
					variantId: line.variantId,
					productTitle: line.productTitle,
					variantSku: line.productSku,
					unitPriceCents: line.unitPriceCents,
					weightGrams: line.weightGrams,
					quantity: line.quantity,
					lineGrossCents: lineGross,
					commissionBasisPoints: commission.basisPoints,
					commissionCents: commission.commissionCents,
					lineNetCents: commission.netCents,
				});

				await reserveVariant(tx, {
					orderId,
					userId: input.userId,
					organizationId: line.organizationId,
					variantId: line.variantId,
					quantity: line.quantity,
				});
			}

			await tx
				.update(orders)
				.set({
					commissionCents: orderCommission,
					businessNetCents: orderNet,
				})
				.where(eq(orders.id, orderId));

			await tx.insert(orderStatusHistory).values({
				orderId,
				status: "confirmed",
				note: "Pedido confirmado con pago contra entrega.",
				createdByUserId: input.userId,
			});

			const [cartRow] = await tx
				.select({ id: cart.id })
				.from(cart)
				.where(eq(cart.userId, input.userId))
				.limit(1);

			if (cartRow) {
				await tx.delete(cartItems).where(eq(cartItems.cartId, cartRow.id));
			}

			return { orderId };
		});
	},

	async listForCustomer(userId) {
		const rows = await db
			.select(summaryColumns)
			.from(orders)
			.where(eq(orders.customerUserId, userId))
			.orderBy(desc(orders.createdAt));
		return rows.map(toSummary);
	},

	async getForCustomer(userId, orderId) {
		const detail = await loadDetail(orderId);
		if (!detail || detail.customerUserId !== userId) return null;
		return detail;
	},

	async listForOrganization(organizationId) {
		const orderIds = db
			.selectDistinct({ id: orderItems.orderId })
			.from(orderItems)
			.where(eq(orderItems.organizationId, organizationId));

		const rows = await db
			.select(summaryColumns)
			.from(orders)
			.where(inArray(orders.id, orderIds))
			.orderBy(desc(orders.createdAt));

		const aggregates = await db
			.select({
				orderId: orderItems.orderId,
				grossCents: sql<number>`coalesce(sum(${orderItems.lineGrossCents}), 0)::int`,
				linesCount: sql<number>`count(*)::int`,
			})
			.from(orderItems)
			.where(eq(orderItems.organizationId, organizationId))
			.groupBy(orderItems.orderId);

		const byOrderId = new Map(aggregates.map((row) => [row.orderId, row]));

		return rows.map((row) => {
			const aggregate = byOrderId.get(row.id);
			const grossCents = aggregate?.grossCents ?? 0;

			return {
				...toSummary(row),
				subtotalCents: grossCents,
				deliveryFeeCents: 0,
				totalCents: grossCents,
				itemsCount: aggregate?.linesCount ?? 0,
				organizationNames: [],
			};
		});
	},

	async getForOrganization(organizationId, orderId) {
		const detail = await loadDetail(orderId);
		if (!detail) return null;

		const items = detail.items.filter(
			(item) => item.organizationId === organizationId,
		);

		if (items.length === 0) return null;

		const subtotalCents = items.reduce(
			(total, item) => total + item.lineGrossCents,
			0,
		);
		const commissionCents = items.reduce(
			(total, item) => total + item.commissionCents,
			0,
		);
		const totalWeightGrams = items.reduce(
			(total, item) => total + item.weightGrams * item.quantity,
			0,
		);

		return {
			...detail,
			items,
			itemsCount: items.length,
			subtotalCents,
			commissionCents,
			businessNetCents: subtotalCents - commissionCents,
			totalWeightGrams,
			deliveryFeeCents: 0,
			totalCents: subtotalCents,
		};
	},

	async listForPlatform() {
		const rows = await db
			.select(summaryColumns)
			.from(orders)
			.orderBy(desc(orders.createdAt));
		return rows.map(toSummary);
	},

	async getForPlatform(orderId) {
		return loadDetail(orderId);
	},

	async updateStatus(input) {
		await db.transaction(async (tx) => {
			const [current] = await tx
				.select({ id: orders.id, status: orders.status })
				.from(orders)
				.where(eq(orders.id, input.orderId))
				.for("update")
				.limit(1);

			if (!current) {
				throw new NotFoundError("La orden no existe.");
			}

			if (current.status === input.status) {
				throw new ConflictError("La orden ya se encuentra en ese estado.");
			}

			const now = new Date();
			const patch: Record<string, unknown> = { status: input.status };

			if (input.status === "preparing") patch.preparedAt = now;
			if (input.status === "out_for_delivery") patch.dispatchedAt = now;
			if (input.status === "delivered") patch.deliveredAt = now;
			if (input.status === "completed") patch.completedAt = now;
			if (input.status === "cancelled") {
				patch.cancelledAt = now;
				patch.cancelledReason = input.note ?? "Cancelada por operaciones.";
			}

			await tx.update(orders).set(patch).where(eq(orders.id, input.orderId));

			await tx.insert(orderStatusHistory).values({
				orderId: input.orderId,
				status: input.status,
				note: input.note,
				createdByUserId: input.actorUserId,
			});

			if (input.status === "delivered") {
				await consumeReservations(tx, input.orderId, input.actorUserId);
			}

			if (input.status === "cancelled") {
				await releaseReservations(tx, input.orderId, input.actorUserId);
			}
		});
	},

	async recordAttempt(input) {
		await db.transaction(async (tx) => {
			const [order] = await tx
				.select({ id: orders.id, customerUserId: orders.customerUserId })
				.from(orders)
				.where(eq(orders.id, input.orderId))
				.limit(1);

			if (!order) {
				throw new NotFoundError("La orden no existe.");
			}

			const [attemptCount] = await tx
				.select({ count: sql<number>`count(*)::int` })
				.from(deliveryAttempts)
				.where(eq(deliveryAttempts.orderId, input.orderId));

			await tx.insert(deliveryAttempts).values({
				orderId: input.orderId,
				attemptNumber: (attemptCount?.count ?? 0) + 1,
				category: input.category,
				reason: input.reason,
				notes: input.notes,
				courierName: input.courierName,
				createdByUserId: input.actorUserId,
			});

			if (input.category === "customer") {
				await tx.insert(customerWarnings).values({
					customerUserId: order.customerUserId,
					orderId: input.orderId,
					reason: input.reason,
				});
			}
		});
	},

	async collectCash(input) {
		await db.transaction(async (tx) => {
			const [order] = await tx
				.select({
					id: orders.id,
					totalCents: orders.totalCents,
					cashStatus: orders.cashStatus,
				})
				.from(orders)
				.where(eq(orders.id, input.orderId))
				.for("update")
				.limit(1);

			if (!order) {
				throw new NotFoundError("La orden no existe.");
			}

			if (
				order.cashStatus === "collected" ||
				order.cashStatus === "handed_over"
			) {
				throw new ConflictError("El efectivo de esta orden ya fue cobrado.");
			}

			await tx.insert(cashCollections).values({
				orderId: input.orderId,
				amountCents: order.totalCents,
				collectedByUserId: input.actorUserId,
				notes: input.notes,
			});

			await tx
				.update(orders)
				.set({ cashStatus: "collected" })
				.where(eq(orders.id, input.orderId));
		});
	},

	async handOverCash(input) {
		await db.transaction(async (tx) => {
			const [collection] = await tx
				.select({
					id: cashCollections.id,
					amountCents: cashCollections.amountCents,
				})
				.from(cashCollections)
				.where(eq(cashCollections.orderId, input.orderId))
				.limit(1);

			if (!collection) {
				throw new ConflictError(
					"Esta orden no tiene una cobranza registrada para rendir.",
				);
			}

			await tx.insert(cashHandovers).values({
				collectionId: collection.id,
				orderId: input.orderId,
				amountCents: collection.amountCents,
				handedOverByUserId: input.actorUserId,
				notes: input.notes,
			});

			await tx
				.update(orders)
				.set({ cashStatus: "handed_over" })
				.where(eq(orders.id, input.orderId));
		});
	},
};

// Referencias usadas solo por tipado de relaciones del esquema.
void organization;
