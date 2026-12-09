import { createId } from "@paralleldrive/cuid2";
import { relations, sql } from "drizzle-orm";
import {
	boolean,
	index,
	integer,
	pgEnum,
	pgTable,
	text,
	timestamp,
	unique,
	uniqueIndex,
	varchar,
} from "drizzle-orm/pg-core";

/* -------------------------------------------------------------------------- */
/* Enumeraciones                                                              */
/* -------------------------------------------------------------------------- */

export const platformRoleEnum = pgEnum("platform_role", ["ADMIN", "USER"]);

export const businessStatusEnum = pgEnum("business_status", [
	"pending",
	"approved",
	"rejected",
]);

export const intakeRequestStatusEnum = pgEnum("intake_request_status", [
	"pending",
	"approved",
	"partially_approved",
	"rejected",
	"cancelled",
]);

export const withdrawalRequestStatusEnum = pgEnum("withdrawal_request_status", [
	"pending",
	"prepared",
	"completed",
	"rejected",
	"cancelled",
]);

export const inventoryMovementTypeEnum = pgEnum("inventory_movement_type", [
	"intake_accepted",
	"withdrawal",
	"dispatch",
	"return",
	"reservation",
	"reservation_release",
	"adjustment",
	"damaged",
]);

export const orderStatusEnum = pgEnum("order_status", [
	"confirmed",
	"preparing",
	"out_for_delivery",
	"delivered",
	"completed",
	"delivery_incident",
	"rescheduled",
	"delivery_failed",
	"cancelled",
]);

export const cashStatusEnum = pgEnum("cash_status", [
	"awaiting_collection",
	"collected",
	"collection_failed",
	"handed_over",
	"not_required",
]);

export const deliveryIncidentCategoryEnum = pgEnum(
	"delivery_incident_category",
	["customer", "operations"],
);

export const inventoryReservationStatusEnum = pgEnum(
	"inventory_reservation_status",
	["active", "released", "consumed"],
);

export const settlementStatusEnum = pgEnum("settlement_status", [
	"pending",
	"paid",
	"cancelled",
]);

/* -------------------------------------------------------------------------- */
/* Identidad (Better Auth)                                                    */
/* -------------------------------------------------------------------------- */

export const user = pgTable("user", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	email: text("email").notNull().unique(),
	emailVerified: boolean("email_verified").default(false).notNull(),
	image: text("image"),
	role: platformRoleEnum("role").default("USER").notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.$onUpdate(() => /* @__PURE__ */ new Date())
		.notNull(),
});

export const session = pgTable("session", {
	id: text("id").primaryKey(),
	expiresAt: timestamp("expires_at").notNull(),
	token: text("token").notNull().unique(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.$onUpdate(() => /* @__PURE__ */ new Date())
		.notNull(),
	ipAddress: text("ip_address"),
	userAgent: text("user_agent"),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	activeOrganizationId: text("active_organization_id"),
});

export const account = pgTable("account", {
	id: text("id").primaryKey(),
	accountId: text("account_id").notNull(),
	providerId: text("provider_id").notNull(),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	idToken: text("id_token"),
	accessTokenExpiresAt: timestamp("access_token_expires_at"),
	refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
	scope: text("scope"),
	password: text("password"),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.$onUpdate(() => /* @__PURE__ */ new Date())
		.notNull(),
});

export const verification = pgTable("verification", {
	id: text("id").primaryKey(),
	identifier: text("identifier").notNull(),
	value: text("value").notNull(),
	expiresAt: timestamp("expires_at").notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.$onUpdate(() => /* @__PURE__ */ new Date())
		.notNull(),
});

/* -------------------------------------------------------------------------- */
/* Organizaciones y negocios                                                  */
/* -------------------------------------------------------------------------- */

export const organization = pgTable("organization", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	slug: text("slug").notNull().unique(),
	logo: text("logo"),
	createdAt: timestamp("created_at").notNull(),
	metadata: text("metadata"),
});

/**
 * Perfil del negocio asociado a la organización. El rol por negocio vive en
 * `member.role` (`owner` | `employee`).
 */
export const business = pgTable(
	"business",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		description: text("description").notNull(),
		phone: varchar("phone", { length: 20 }),
		address: text("address"),
		status: businessStatusEnum("status").default("pending").notNull(),
		submittedAt: timestamp("submitted_at").defaultNow().notNull(),
		reviewedAt: timestamp("reviewed_at"),
		reviewedByUserId: text("reviewed_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		rejectionReason: text("rejection_reason"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		uniqueIndex("business_organization_id_idx").on(table.organizationId),
	],
);

export const businessRelations = relations(business, ({ one }) => ({
	organization: one(organization, {
		fields: [business.organizationId],
		references: [organization.id],
	}),
	reviewer: one(user, {
		fields: [business.reviewedByUserId],
		references: [user.id],
	}),
}));

export const member = pgTable("member", {
	id: text("id").primaryKey(),
	organizationId: text("organization_id")
		.notNull()
		.references(() => organization.id, { onDelete: "cascade" }),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	role: text("role").default("member").notNull(),
	createdAt: timestamp("created_at").notNull(),
});

export const invitation = pgTable("invitation", {
	id: text("id").primaryKey(),
	organizationId: text("organization_id")
		.notNull()
		.references(() => organization.id, { onDelete: "cascade" }),
	email: text("email").notNull(),
	role: text("role"),
	status: text("status").default("pending").notNull(),
	expiresAt: timestamp("expires_at").notNull(),
	inviterId: text("inviter_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
});

export const solicitudColaborador = pgTable("solicitud_colaborador", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	name: varchar("name", { length: 30 }).notNull(),
	phone: varchar("phone", { length: 8 }),
	message: text("message").notNull(),
	status: text("status").default("pending").notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull(),
});

/* -------------------------------------------------------------------------- */
/* Catálogo                                                                   */
/* -------------------------------------------------------------------------- */

export const category = pgTable("category", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	slug: varchar("slug", { length: 30 }).notNull().unique(),
	title: varchar("title", { length: 30 }).notNull(),
});

export const products = pgTable(
	"products",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		slug: varchar("slug", { length: 60 }).notNull().unique(),
		title: varchar("title", { length: 30 }).notNull(),
		description: text("description").notNull(),
		/** Precio de referencia en centavos; cada variante puede sobreescribirlo. */
		priceCents: integer("price_cents").notNull(),
		createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { mode: "date" })
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
		deletedAt: timestamp("deleted_at", { mode: "date" }),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		categoryId: text("category_id")
			.notNull()
			.references(() => category.id, { onDelete: "restrict" }),
	},
	(table) => [
		index("search_index").using(
			"gin",
			sql`(
        setweight(to_tsvector('spanish', ${table.title}), 'A') ||
        setweight(to_tsvector('spanish', ${table.description}), 'B')
    )`,
		),
		index("products_organization_id_idx").on(table.organizationId),
	],
);

export const options = pgTable("options", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	name: varchar("name", { length: 30 }).notNull(),
	position: integer("position").notNull(),
	productId: text("product_id")
		.notNull()
		.references(() => products.id, { onDelete: "cascade" }),
});

export const optionValues = pgTable("option_values", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	value: varchar("value", { length: 30 }).notNull(),
	optionId: text("option_id")
		.notNull()
		.references(() => options.id, { onDelete: "cascade" }),
});

export const variants = pgTable("variants", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	sku: varchar("sku", { length: 30 }).notNull().unique(),
	priceCents: integer("price_cents").notNull(),
	/** Peso del producto sin caja ni embalaje, en gramos. */
	weightGrams: integer("weight_grams").notNull(),
	productId: text("product_id")
		.notNull()
		.references(() => products.id, { onDelete: "cascade" }),
});

export const variantOptionValues = pgTable("variant_option_values", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	optionValuesId: text("option_values_id")
		.notNull()
		.references(() => optionValues.id, { onDelete: "cascade" }),
	variantId: text("variant_id")
		.notNull()
		.references(() => variants.id, { onDelete: "cascade" }),
});

export const images = pgTable("images", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	publicId: text("public_id").notNull(),
	url: text("url").notNull(),
	productId: text("product_id").references(() => products.id, {
		onDelete: "cascade",
	}),
	optionValueId: text("option_value_id").references(() => optionValues.id, {
		onDelete: "set null",
	}),
	position: integer("position").default(0).notNull(),
});

export const productsRelations = relations(products, ({ many, one }) => ({
	options: many(options),
	variants: many(variants),
	images: many(images),
	category: one(category, {
		fields: [products.categoryId],
		references: [category.id],
	}),
	organization: one(organization, {
		fields: [products.organizationId],
		references: [organization.id],
	}),
}));

export const optionsRelations = relations(options, ({ one, many }) => ({
	product: one(products, {
		fields: [options.productId],
		references: [products.id],
	}),
	values: many(optionValues),
}));

export const optionValuesRelations = relations(
	optionValues,
	({ one, many }) => ({
		option: one(options, {
			fields: [optionValues.optionId],
			references: [options.id],
		}),
		images: many(images),
	}),
);

export const variantsRelations = relations(variants, ({ one, many }) => ({
	product: one(products, {
		fields: [variants.productId],
		references: [products.id],
	}),
	variantOptions: many(variantOptionValues),
	inventoryItems: many(inventoryItems),
}));

export const variantOptionValuesRelations = relations(
	variantOptionValues,
	({ one }) => ({
		variant: one(variants, {
			fields: [variantOptionValues.variantId],
			references: [variants.id],
		}),
		optionValue: one(optionValues, {
			fields: [variantOptionValues.optionValuesId],
			references: [optionValues.id],
		}),
	}),
);

export const imagesRelations = relations(images, ({ one }) => ({
	product: one(products, {
		fields: [images.productId],
		references: [products.id],
	}),
	optionValue: one(optionValues, {
		fields: [images.optionValueId],
		references: [optionValues.id],
	}),
}));

/* -------------------------------------------------------------------------- */
/* Contenido de la portada                                                    */
/* -------------------------------------------------------------------------- */

export const bannerHome = pgTable("banner_home", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	title: varchar("title", { length: 200 }),
	description: varchar("description", { length: 400 }),
	callToActionText: varchar("call_to_action_text", { length: 30 }).$defaultFn(
		() => "Leer más",
	),
	imageId: text("image_id")
		.notNull()
		.references(() => images.id, { onDelete: "cascade" }),
	active: boolean().default(true).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const homeSection = pgTable("home_section", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	title: varchar("title", { length: 200 }).notNull(),
});

export const itemSection = pgTable("item_section", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	imageId: text("image_id")
		.notNull()
		.references(() => images.id, { onDelete: "cascade" }),
	title: varchar("title", { length: 300 }).notNull(),
	url: varchar("url", { length: 300 }).notNull(),
});

export const itemSectionHomeSection = pgTable("item_section_home_section", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	itemSectionId: text("item_section_id")
		.notNull()
		.references(() => itemSection.id, { onDelete: "cascade" }),
	homeSectionId: text("home_section_id")
		.notNull()
		.references(() => homeSection.id, { onDelete: "cascade" }),
});

/* -------------------------------------------------------------------------- */
/* Carrito                                                                    */
/* -------------------------------------------------------------------------- */

export const cart = pgTable(
	"cart",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [uniqueIndex("user_cart_idx").on(table.userId)],
);

export const cartRelations = relations(cart, ({ one, many }) => ({
	user: one(user, {
		fields: [cart.userId],
		references: [user.id],
	}),
	items: many(cartItems),
}));

export const cartItems = pgTable(
	"cart_items",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),

		cartId: text("cart_id")
			.notNull()
			.references(() => cart.id, { onDelete: "cascade" }),

		variantId: text("variant_id")
			.notNull()
			.references(() => variants.id, { onDelete: "cascade" }),

		quantity: integer("quantity").default(1).notNull(),

		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		uniqueIndex("cart_items_cart_variant_idx").on(
			table.cartId,
			table.variantId,
		),
	],
);

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
	cart: one(cart, {
		fields: [cartItems.cartId],
		references: [cart.id],
	}),
	variant: one(variants, {
		fields: [cartItems.variantId],
		references: [variants.id],
	}),
}));

/* -------------------------------------------------------------------------- */
/* Almacén e inventario                                                       */
/* -------------------------------------------------------------------------- */

/** Almacén físico central de Pídelo. */
export const warehouse = pgTable("warehouse", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	name: varchar("name", { length: 100 }).notNull().unique(),
	address: text("address"),
	active: boolean("active").default(true).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});

/**
 * Existencias por almacén, negocio y variante. Solo el personal de Pídelo
 * modifica estas cantidades a través de movimientos auditables.
 */
export const inventoryItems = pgTable(
	"inventory_items",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		warehouseId: text("warehouse_id")
			.notNull()
			.references(() => warehouse.id, { onDelete: "restrict" }),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "restrict" }),
		variantId: text("variant_id")
			.notNull()
			.references(() => variants.id, { onDelete: "restrict" }),
		quantityOnHand: integer("quantity_on_hand").default(0).notNull(),
		quantityReserved: integer("quantity_reserved").default(0).notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		unique("inventory_items_scope_unique").on(
			table.warehouseId,
			table.organizationId,
			table.variantId,
		),
		index("inventory_items_organization_idx").on(table.organizationId),
	],
);

export const inventoryItemsRelations = relations(inventoryItems, ({ one }) => ({
	warehouse: one(warehouse, {
		fields: [inventoryItems.warehouseId],
		references: [warehouse.id],
	}),
	organization: one(organization, {
		fields: [inventoryItems.organizationId],
		references: [organization.id],
	}),
	variant: one(variants, {
		fields: [inventoryItems.variantId],
		references: [variants.id],
	}),
}));

/** Todo cambio de inventario deja un movimiento auditable. */
export const inventoryMovements = pgTable(
	"inventory_movements",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		inventoryItemId: text("inventory_item_id")
			.notNull()
			.references(() => inventoryItems.id, { onDelete: "restrict" }),
		warehouseId: text("warehouse_id")
			.notNull()
			.references(() => warehouse.id, { onDelete: "restrict" }),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "restrict" }),
		variantId: text("variant_id")
			.notNull()
			.references(() => variants.id, { onDelete: "restrict" }),
		type: inventoryMovementTypeEnum("type").notNull(),
		/** Cantidad positiva; el tipo indica si suma o resta. */
		quantity: integer("quantity").notNull(),
		reason: text("reason").notNull(),
		intakeRequestId: text("intake_request_id").references(
			() => intakeRequests.id,
			{ onDelete: "set null" },
		),
		withdrawalRequestId: text("withdrawal_request_id").references(
			() => withdrawalRequests.id,
			{ onDelete: "set null" },
		),
		orderId: text("order_id").references(() => orders.id, {
			onDelete: "set null",
		}),
		createdByUserId: text("created_by_user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("inventory_movements_organization_idx").on(table.organizationId),
	],
);

/* -------------------------------------------------------------------------- */
/* Solicitudes de ingreso al almacén                                          */
/* -------------------------------------------------------------------------- */

export const intakeRequests = pgTable(
	"intake_requests",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "restrict" }),
		status: intakeRequestStatusEnum("status").default("pending").notNull(),
		notes: text("notes"),
		submittedByUserId: text("submitted_by_user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		reviewedByUserId: text("reviewed_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		reviewedAt: timestamp("reviewed_at"),
		rejectionReason: text("rejection_reason"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		index("intake_requests_organization_idx").on(table.organizationId),
		index("intake_requests_status_idx").on(table.status),
	],
);

export const intakeRequestItems = pgTable("intake_request_items", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	requestId: text("request_id")
		.notNull()
		.references(() => intakeRequests.id, { onDelete: "cascade" }),
	variantId: text("variant_id")
		.notNull()
		.references(() => variants.id, { onDelete: "restrict" }),
	requestedQuantity: integer("requested_quantity").notNull(),
	receivedQuantity: integer("received_quantity").default(0).notNull(),
	acceptedQuantity: integer("accepted_quantity").default(0).notNull(),
	rejectionReason: text("rejection_reason"),
});

export const intakeRequestsRelations = relations(
	intakeRequests,
	({ one, many }) => ({
		organization: one(organization, {
			fields: [intakeRequests.organizationId],
			references: [organization.id],
		}),
		items: many(intakeRequestItems),
	}),
);

export const intakeRequestItemsRelations = relations(
	intakeRequestItems,
	({ one }) => ({
		request: one(intakeRequests, {
			fields: [intakeRequestItems.requestId],
			references: [intakeRequests.id],
		}),
		variant: one(variants, {
			fields: [intakeRequestItems.variantId],
			references: [variants.id],
		}),
	}),
);

/* -------------------------------------------------------------------------- */
/* Solicitudes de retiro del almacén                                          */
/* -------------------------------------------------------------------------- */

export const withdrawalRequests = pgTable(
	"withdrawal_requests",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "restrict" }),
		status: withdrawalRequestStatusEnum("status").default("pending").notNull(),
		notes: text("notes"),
		submittedByUserId: text("submitted_by_user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		preparedByUserId: text("prepared_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		preparedAt: timestamp("prepared_at"),
		completedByUserId: text("completed_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		completedAt: timestamp("completed_at"),
		receivedBy: text("received_by"),
		rejectionReason: text("rejection_reason"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		index("withdrawal_requests_organization_idx").on(table.organizationId),
		index("withdrawal_requests_status_idx").on(table.status),
	],
);

export const withdrawalRequestItems = pgTable("withdrawal_request_items", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	requestId: text("request_id")
		.notNull()
		.references(() => withdrawalRequests.id, { onDelete: "cascade" }),
	variantId: text("variant_id")
		.notNull()
		.references(() => variants.id, { onDelete: "restrict" }),
	requestedQuantity: integer("requested_quantity").notNull(),
	preparedQuantity: integer("prepared_quantity").default(0).notNull(),
	withdrawnQuantity: integer("withdrawn_quantity").default(0).notNull(),
});

export const withdrawalRequestsRelations = relations(
	withdrawalRequests,
	({ one, many }) => ({
		organization: one(organization, {
			fields: [withdrawalRequests.organizationId],
			references: [organization.id],
		}),
		items: many(withdrawalRequestItems),
	}),
);

export const withdrawalRequestItemsRelations = relations(
	withdrawalRequestItems,
	({ one }) => ({
		request: one(withdrawalRequests, {
			fields: [withdrawalRequestItems.requestId],
			references: [withdrawalRequests.id],
		}),
		variant: one(variants, {
			fields: [withdrawalRequestItems.variantId],
			references: [variants.id],
		}),
	}),
);

/* -------------------------------------------------------------------------- */
/* Tarifas de entrega                                                         */
/* -------------------------------------------------------------------------- */

export const deliveryZones = pgTable("delivery_zones", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	name: varchar("name", { length: 80 }).notNull().unique(),
	active: boolean("active").default(true).notNull(),
	createdAt: timestamp("created_at", { mode: "date" })
		.defaultNow()
		.notNull(),
});

/**
 * Tarifa de entrega para una zona y un rango de peso. Los rangos son
 * inclusivos por abajo y exclusivos por arriba; `maxWeightGrams` nulo
 * representa el último tramo sin límite.
 */
export const deliveryRates = pgTable(
	"delivery_rates",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		zoneId: text("zone_id")
			.notNull()
			.references(() => deliveryZones.id, { onDelete: "cascade" }),
		minWeightGrams: integer("min_weight_grams").notNull(),
		maxWeightGrams: integer("max_weight_grams"),
		feeCents: integer("fee_cents").notNull(),
		currency: varchar("currency", { length: 3 }).default("CUP").notNull(),
		active: boolean("active").default(true).notNull(),
		validFrom: timestamp("valid_from", { mode: "date" })
			.defaultNow()
			.notNull(),
		createdAt: timestamp("created_at", { mode: "date" })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("delivery_rates_zone_idx").on(table.zoneId),
		unique("delivery_rates_zone_range_idx").on(
			table.zoneId,
			table.minWeightGrams,
			table.validFrom,
		),
	],
);

/* -------------------------------------------------------------------------- */
/* Órdenes                                                                    */
/* -------------------------------------------------------------------------- */

export const orders = pgTable(
	"orders",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		customerUserId: text("customer_user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		status: orderStatusEnum("status").default("confirmed").notNull(),
		cashStatus: cashStatusEnum("cash_status")
			.default("awaiting_collection")
			.notNull(),
		currency: varchar("currency", { length: 3 }).default("CUP").notNull(),

		subtotalCents: integer("subtotal_cents").notNull(),
		deliveryFeeCents: integer("delivery_fee_cents").default(0).notNull(),
		totalCents: integer("total_cents").notNull(),
		totalWeightGrams: integer("total_weight_grams").notNull(),

		deliveryZoneId: text("delivery_zone_id")
			.notNull()
			.references(() => deliveryZones.id, { onDelete: "restrict" }),
		deliveryZoneName: varchar("delivery_zone_name", { length: 80 }).notNull(),
		deliveryAddress: text("delivery_address").notNull(),
		deliveryNotes: text("delivery_notes"),
		recipientName: varchar("recipient_name", { length: 120 }).notNull(),
		recipientPhone: varchar("recipient_phone", { length: 20 }),
		courierName: varchar("courier_name", { length: 120 }),

		commissionBasisPoints: integer("commission_basis_points")
			.default(1500)
			.notNull(),
		commissionCents: integer("commission_cents").default(0).notNull(),
		businessNetCents: integer("business_net_cents").default(0).notNull(),

		confirmedAt: timestamp("confirmed_at", { mode: "date" })
			.defaultNow()
			.notNull(),
		preparedAt: timestamp("prepared_at", { mode: "date" }),
		dispatchedAt: timestamp("dispatched_at", { mode: "date" }),
		deliveredAt: timestamp("delivered_at", { mode: "date" }),
		completedAt: timestamp("completed_at", { mode: "date" }),
		cancelledAt: timestamp("cancelled_at", { mode: "date" }),
		cancelledReason: text("cancelled_reason"),
		createdAt: timestamp("created_at", { mode: "date" })
			.defaultNow()
			.notNull(),
		updatedAt: timestamp("updated_at", { mode: "date" })
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		index("orders_customer_idx").on(table.customerUserId),
		index("orders_status_idx").on(table.status),
		index("orders_zone_idx").on(table.deliveryZoneId),
	],
);

export const orderItems = pgTable(
	"order_items",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		orderId: text("order_id")
			.notNull()
			.references(() => orders.id, { onDelete: "cascade" }),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "restrict" }),
		productId: text("product_id")
			.notNull()
			.references(() => products.id, { onDelete: "restrict" }),
		variantId: text("variant_id")
			.notNull()
			.references(() => variants.id, { onDelete: "restrict" }),

		productTitle: varchar("product_title", { length: 120 }).notNull(),
		variantSku: varchar("variant_sku", { length: 60 }).notNull(),
		unitPriceCents: integer("unit_price_cents").notNull(),
		weightGrams: integer("weight_grams").notNull(),
		quantity: integer("quantity").notNull(),

		lineGrossCents: integer("line_gross_cents").notNull(),
		commissionBasisPoints: integer("commission_basis_points").notNull(),
		commissionCents: integer("commission_cents").notNull(),
		lineNetCents: integer("line_net_cents").notNull(),
		createdAt: timestamp("created_at", { mode: "date" })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("order_items_order_idx").on(table.orderId),
		index("order_items_organization_idx").on(table.organizationId),
	],
);

export const orderStatusHistory = pgTable(
	"order_status_history",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		orderId: text("order_id")
			.notNull()
			.references(() => orders.id, { onDelete: "cascade" }),
		status: orderStatusEnum("status").notNull(),
		note: text("note"),
		createdByUserId: text("created_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { mode: "date" })
			.defaultNow()
			.notNull(),
	},
	(table) => [index("order_status_history_order_idx").on(table.orderId)],
);

/** Reservas de inventario asociadas a una orden. */
export const inventoryReservations = pgTable(
	"inventory_reservations",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		orderId: text("order_id")
			.notNull()
			.references(() => orders.id, { onDelete: "cascade" }),
		warehouseId: text("warehouse_id")
			.notNull()
			.references(() => warehouse.id, { onDelete: "restrict" }),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "restrict" }),
		variantId: text("variant_id")
			.notNull()
			.references(() => variants.id, { onDelete: "restrict" }),
		quantity: integer("quantity").notNull(),
		status: inventoryReservationStatusEnum("status")
			.default("active")
			.notNull(),
		createdAt: timestamp("created_at", { mode: "date" })
			.defaultNow()
			.notNull(),
		releasedAt: timestamp("released_at", { mode: "date" }),
	},
	(table) => [
		index("inventory_reservations_order_idx").on(table.orderId),
	],
);

/* -------------------------------------------------------------------------- */
/* Cobro en efectivo y entregas                                              */
/* -------------------------------------------------------------------------- */

export const cashCollections = pgTable("cash_collections", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	orderId: text("order_id")
		.notNull()
		.unique()
		.references(() => orders.id, { onDelete: "cascade" }),
	amountCents: integer("amount_cents").notNull(),
	currency: varchar("currency", { length: 3 }).default("CUP").notNull(),
	collectedByUserId: text("collected_by_user_id")
		.notNull()
		.references(() => user.id, { onDelete: "restrict" }),
	collectedAt: timestamp("collected_at", { mode: "date" })
		.defaultNow()
		.notNull(),
	notes: text("notes"),
});

export const cashHandovers = pgTable("cash_handovers", {
	id: text("id")
		.$defaultFn(() => createId())
		.primaryKey(),
	collectionId: text("collection_id")
		.notNull()
		.references(() => cashCollections.id, { onDelete: "cascade" }),
	orderId: text("order_id")
		.notNull()
		.references(() => orders.id, { onDelete: "cascade" }),
	amountCents: integer("amount_cents").notNull(),
	handedOverByUserId: text("handed_over_by_user_id")
		.notNull()
		.references(() => user.id, { onDelete: "restrict" }),
	receivedByUserId: text("received_by_user_id").references(() => user.id, {
		onDelete: "set null",
	}),
	handedAt: timestamp("handed_at", { mode: "date" })
		.defaultNow()
		.notNull(),
	notes: text("notes"),
});

export const deliveryAttempts = pgTable(
	"delivery_attempts",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		orderId: text("order_id")
			.notNull()
			.references(() => orders.id, { onDelete: "cascade" }),
		attemptNumber: integer("attempt_number").notNull(),
		category: deliveryIncidentCategoryEnum("category").notNull(),
		reason: text("reason").notNull(),
		notes: text("notes"),
		courierName: varchar("courier_name", { length: 120 }),
		createdByUserId: text("created_by_user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		createdAt: timestamp("created_at", { mode: "date" })
			.defaultNow()
			.notNull(),
	},
	(table) => [index("delivery_attempts_order_idx").on(table.orderId)],
);

export const customerWarnings = pgTable(
	"customer_warnings",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		customerUserId: text("customer_user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		orderId: text("order_id").references(() => orders.id, {
			onDelete: "set null",
		}),
		reason: text("reason").notNull(),
		active: boolean("active").default(true).notNull(),
		consumedAt: timestamp("consumed_at", { mode: "date" }),
		createdAt: timestamp("created_at", { mode: "date" })
			.defaultNow()
			.notNull(),
	},
	(table) => [index("customer_warnings_customer_idx").on(table.customerUserId)],
);

/* -------------------------------------------------------------------------- */
/* Liquidaciones de negocio                                                   */
/* -------------------------------------------------------------------------- */

export const businessSettlements = pgTable(
	"business_settlements",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "restrict" }),
		periodStart: timestamp("period_start", { mode: "date" }).notNull(),
		periodEnd: timestamp("period_end", { mode: "date" }).notNull(),
		grossCents: integer("gross_cents").notNull(),
		commissionCents: integer("commission_cents").notNull(),
		netCents: integer("net_cents").notNull(),
		status: settlementStatusEnum("status").default("pending").notNull(),
		reference: text("reference"),
		notes: text("notes"),
		createdByUserId: text("created_by_user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		paidAt: timestamp("paid_at", { mode: "date" }),
		createdAt: timestamp("created_at", { mode: "date" })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("business_settlements_organization_idx").on(table.organizationId),
	],
);

export const businessSettlementLines = pgTable(
	"business_settlement_lines",
	{
		id: text("id")
			.$defaultFn(() => createId())
			.primaryKey(),
		settlementId: text("settlement_id")
			.notNull()
			.references(() => businessSettlements.id, { onDelete: "cascade" }),
		orderItemId: text("order_item_id")
			.notNull()
			.references(() => orderItems.id, { onDelete: "restrict" }),
		grossCents: integer("gross_cents").notNull(),
		commissionCents: integer("commission_cents").notNull(),
		netCents: integer("net_cents").notNull(),
	},
);

/* -------------------------------------------------------------------------- */
/* Tipos inferidos                                                            */
/* -------------------------------------------------------------------------- */

export type Business = typeof business.$inferSelect;
export type NewBusiness = typeof business.$inferInsert;
export type Warehouse = typeof warehouse.$inferSelect;
export type NewWarehouse = typeof warehouse.$inferInsert;
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type InventoryMovement = typeof inventoryMovements.$inferSelect;
export type IntakeRequest = typeof intakeRequests.$inferSelect;
export type IntakeRequestItem = typeof intakeRequestItems.$inferSelect;
export type WithdrawalRequest = typeof withdrawalRequests.$inferSelect;
export type WithdrawalRequestItem = typeof withdrawalRequestItems.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Variant = typeof variants.$inferSelect;

export type DeliveryZone = typeof deliveryZones.$inferSelect;
export type DeliveryRate = typeof deliveryRates.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderStatusHistory = typeof orderStatusHistory.$inferSelect;
export type InventoryReservation = typeof inventoryReservations.$inferSelect;
export type CashCollection = typeof cashCollections.$inferSelect;
export type CashHandover = typeof cashHandovers.$inferSelect;
export type DeliveryAttempt = typeof deliveryAttempts.$inferSelect;
export type CustomerWarning = typeof customerWarnings.$inferSelect;
export type BusinessSettlement = typeof businessSettlements.$inferSelect;
export type BusinessSettlementLine = typeof businessSettlementLines.$inferSelect;
