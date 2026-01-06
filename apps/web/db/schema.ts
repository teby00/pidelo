import { createId } from "@paralleldrive/cuid2";
import { sql } from "drizzle-orm";
import {
  boolean,
  decimal,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { title } from "process";

export const platformRoleEnum = pgEnum("platform_role", ["ADMIN", "USER"]);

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

export const organization = pgTable("organization", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logo: text("logo"),
  createdAt: timestamp("created_at").notNull(),
  metadata: text("metadata"),
});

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
    slug: varchar("slug", { length: 30 }).notNull().unique(),
    title: varchar("title", { length: 30 }).notNull(),
    description: text("description").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => category.id, { onDelete: "cascade" }),
  },
  (table) => [
    index("search_index").using(
      "gin",
      sql`(
        setweight(to_tsvector('spanish, ${table.title}), 'A') ||
        setweight(to_tsvector('spanish', ${table.description}), 'B')
    )`
    ),
  ]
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

export const images = pgTable("images", {
  id: text("id")
    .$defaultFn(() => createId())
    .primaryKey(),
  publicId: text("public_id").notNull(),
  url: text("url").notNull(),
});

export const variants = pgTable("variants", {
  id: text("id")
    .$defaultFn(() => createId())
    .primaryKey(),
  sku: varchar("sku", { length: 30 }).notNull().unique(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  stock: integer("stock").notNull(),
  weight: decimal("weight", { precision: 10, scale: 2 }).notNull(),
  imageId: text("image_id")
    .notNull()
    .references(() => images.id, { onDelete: "cascade" }),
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

export const bannerHome = pgTable("banner_home", {
  id: text("id")
    .$defaultFn(() => createId())
    .primaryKey(),
  title: varchar("title", { length: 200 }),
  description: varchar("description", { length: 400 }),
  callToActionText: varchar("call_to_action_text", { length: 30 }).$defaultFn(
    () => "Leer más"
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
