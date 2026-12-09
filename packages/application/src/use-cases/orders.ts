import {
	assertOrderStatusTransition,
	ConflictError,
	NotFoundError,
	resolveDeliveryRate,
	ValidationError,
} from "@repo/domain";
import type { ZodError } from "zod";
import { type Actor, assertOrganizationPermission, assertPlatformRole } from "../actor";
import type { OrderDetail, OrderSummary, Repositories } from "../ports";
import {
	collectCashSchema,
	createOrderSchema,
	deliveryAttemptSchema,
	handoverCashSchema,
	updateOrderStatusSchema,
} from "../schemas";

function parseOrThrow<T>(parse: () => T): T {
	try {
		return parse();
	} catch (error) {
		const zodError = error as ZodError;
		const first = zodError.issues?.[0];
		throw new ValidationError(first?.message ?? "Los datos enviados no son válidos.");
	}
}

/**
 * Confirma la compra del carrito actual. El servidor recalcula la tarifa de
 * entrega según la zona y el peso total, y reserva el inventario de forma
 * atómica al crear la orden.
 */
export async function createOrder(
	repositories: Repositories,
	actor: Actor,
	rawInput: unknown,
): Promise<{ orderId: string }> {
	const input = parseOrThrow(() => createOrderSchema.parse(rawInput));

	const cart = await repositories.cart.get(actor.userId);

	if (cart.items.length === 0) {
		throw new ConflictError("Tu carrito está vacío.");
	}

	const zone = await repositories.deliveryZones.getDetail(input.zoneId);

	if (!zone || !zone.active) {
		throw new NotFoundError("La zona de entrega seleccionada no está disponible.");
	}

	const activeRates = zone.rates.filter((rate) => rate.active);
	const rate = resolveDeliveryRate(activeRates, cart.totalWeightGrams);

	if (!rate) {
		throw new ConflictError("No hay una tarifa de entrega configurada para el peso de tu compra en esa zona.");
	}

	return repositories.orders.createFromCart({
		userId: actor.userId,
		zoneId: zone.id,
		address: input.address,
		recipientName: input.recipientName,
		recipientPhone: input.recipientPhone,
		notes: input.notes,
	});
}

export async function listCustomerOrders(repositories: Repositories, actor: Actor): Promise<OrderSummary[]> {
	return repositories.orders.listForCustomer(actor.userId);
}

export async function getCustomerOrder(
	repositories: Repositories,
	actor: Actor,
	orderId: string,
): Promise<OrderDetail | null> {
	return repositories.orders.getForCustomer(actor.userId, orderId);
}

export async function listOrganizationOrders(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
): Promise<OrderSummary[]> {
	assertOrganizationPermission(actor, organizationId, "sales:read");
	return repositories.orders.listForOrganization(organizationId);
}

export async function getOrganizationOrder(
	repositories: Repositories,
	actor: Actor,
	organizationId: string,
	orderId: string,
): Promise<OrderDetail | null> {
	assertOrganizationPermission(actor, organizationId, "sales:read");
	return repositories.orders.getForOrganization(organizationId, orderId);
}

export async function listPlatformOrders(repositories: Repositories, actor: Actor): Promise<OrderSummary[]> {
	assertPlatformRole(actor);
	return repositories.orders.listForPlatform();
}

export async function getPlatformOrder(
	repositories: Repositories,
	actor: Actor,
	orderId: string,
): Promise<OrderDetail | null> {
	assertPlatformRole(actor);
	return repositories.orders.getForPlatform(orderId);
}

/** Cambia el estado de una orden aplicando la máquina de estados del dominio. */
export async function updateOrderStatus(repositories: Repositories, actor: Actor, rawInput: unknown): Promise<void> {
	const input = parseOrThrow(() => updateOrderStatusSchema.parse(rawInput));

	if (actor.platformRole !== "ADMIN") {
		throw new ConflictError("Solo el equipo de Pídelo gestiona el cumplimiento de pedidos.");
	}

	const order = await repositories.orders.getForPlatform(input.orderId);

	if (!order) {
		throw new NotFoundError("La orden no existe.");
	}

	assertOrderStatusTransition(order.status, input.status);

	await repositories.orders.updateStatus({
		orderId: input.orderId,
		status: input.status,
		note: input.note,
		actorUserId: actor.userId,
	});
}

/** Registra un intento fallido de entrega y su causa. */
export async function recordDeliveryAttempt(
	repositories: Repositories,
	actor: Actor,
	rawInput: unknown,
): Promise<void> {
	assertPlatformRole(actor);
	const input = parseOrThrow(() => deliveryAttemptSchema.parse(rawInput));

	const order = await repositories.orders.getForPlatform(input.orderId);

	if (!order) {
		throw new NotFoundError("La orden no existe.");
	}

	if (order.status !== "out_for_delivery") {
		throw new ConflictError("Solo se registran intentos fallidos de una orden en reparto.");
	}

	await repositories.orders.recordAttempt({
		orderId: input.orderId,
		category: input.category,
		reason: input.reason,
		notes: input.notes,
		courierName: input.courierName,
		actorUserId: actor.userId,
	});
}

/** Confirma la cobranza en efectivo. Nunca lo hace el propio cliente. */
export async function collectOrderCash(repositories: Repositories, actor: Actor, rawInput: unknown): Promise<void> {
	assertPlatformRole(actor);
	const input = parseOrThrow(() => collectCashSchema.parse(rawInput));

	const order = await repositories.orders.getForPlatform(input.orderId);

	if (!order) {
		throw new NotFoundError("La orden no existe.");
	}

	if (order.cashStatus !== "awaiting_collection" && order.cashStatus !== "collection_failed") {
		throw new ConflictError("Esta orden no tiene un cobro pendiente.");
	}

	if (order.status !== "delivered" && order.status !== "completed") {
		throw new ConflictError("Solo se cobra una orden que ya fue entregada al cliente.");
	}

	await repositories.orders.collectCash({
		orderId: input.orderId,
		actorUserId: actor.userId,
		notes: input.notes,
	});
}

/** Registra la rendición del efectivo cobrado a contabilidad. */
export async function handOverOrderCash(repositories: Repositories, actor: Actor, rawInput: unknown): Promise<void> {
	assertPlatformRole(actor);
	const input = parseOrThrow(() => handoverCashSchema.parse(rawInput));

	const order = await repositories.orders.getForPlatform(input.orderId);

	if (!order) {
		throw new NotFoundError("La orden no existe.");
	}

	if (order.cashStatus !== "collected") {
		throw new ConflictError("Solo se rinde el efectivo ya cobrado.");
	}

	await repositories.orders.handOverCash({
		orderId: input.orderId,
		actorUserId: actor.userId,
		notes: input.notes,
	});
}
