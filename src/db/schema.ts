import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const nowMs = sql`strftime('%s','now') * 1000`;

/** Пользователи магазина. */
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  city: text("city").notNull().default(""),
  address: text("address").notNull().default(""),
  role: text("role").notNull().default("customer"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
});

/** Серверные сессии. В базе хранится только хеш токена. */
export const sessions = sqliteTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (table) => [index("sessions_user_idx").on(table.userId)]
);

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  short: text("short").notNull().default(""),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  image: text("image").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id),
    name: text("name").notNull(),
    priceKopecks: integer("price_kopecks").notNull(),
    oldPriceKopecks: integer("old_price_kopecks"),
    description: text("description").notNull(),
    story: text("story").notNull().default(""),
    composition: text("composition").notNull(),
    care: text("care").notNull(),
    width: integer("width").notNull(),
    depth: integer("depth").notNull(),
    height: integer("height").notNull(),
    tags: text("tags").notNull().default("[]"),
    cutoutImage: text("cutout_image").notNull().default(""),
    pairs: text("pairs").notNull().default("[]"),
    isNew: integer("is_new", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("products_category_idx").on(table.categoryId)]
);

export const productVariants = sqliteTable(
  "product_variants",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    colorHex: text("color_hex").notNull(),
    priceDelta: integer("price_delta").notNull().default(0),
    inStock: integer("in_stock", { mode: "boolean" }).notNull().default(true),
    stock: integer("stock").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("product_variants_product_idx").on(table.productId)]
);

/** Пути к фотографиям товаров. Файлы лежат в public/uploads. */
export const productImages = sqliteTable(
  "product_images",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("product_images_product_idx").on(table.productId)]
);

export const promotions = sqliteTable("promotions", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  badge: text("badge").notNull().default(""),
  discountLabel: text("discount_label").notNull().default(""),
  terms: text("terms").notNull().default(""),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  startsAt: text("starts_at"),
  endsAt: text("ends_at"),
});

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    customer: text("customer").notNull(),
    delivery: text("delivery").notNull(),
    payment: text("payment").notNull(),
    comment: text("comment").notNull().default(""),
    items: text("items").notNull(),
    promo: text("promo"),
    subtotal: integer("subtotal").notNull(),
    discount: integer("discount").notNull().default(0),
    shipping: integer("shipping").notNull().default(0),
    services: integer("services").notNull().default(0),
    total: integer("total").notNull(),
    status: text("status").notNull().default("new"),
    stockRestored: integer("stock_restored", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (table) => [index("orders_user_idx").on(table.userId)]
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull(),
    variantId: text("variant_id").notNull(),
    name: text("name").notNull(),
    variantName: text("variant_name").notNull(),
    qty: integer("qty").notNull(),
    priceKopecks: integer("price_kopecks").notNull(),
    sumKopecks: integer("sum_kopecks").notNull(),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)]
);

export const orderStatusHistory = sqliteTable(
  "order_status_history",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    changedByUserId: text("changed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    changedByName: text("changed_by_name").notNull().default("Система"),
    comment: text("comment").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (table) => [
    index("order_status_history_order_idx").on(table.orderId),
    index("order_status_history_created_idx").on(table.createdAt),
  ]
);

export const stockMovements = sqliteTable(
  "stock_movements",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").notNull(),
    variantId: text("variant_id").notNull(),
    change: integer("change").notNull(),
    reason: text("reason").notNull(),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    comment: text("comment").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (table) => [
    index("stock_movements_variant_idx").on(table.variantId),
    index("stock_movements_created_idx").on(table.createdAt),
  ]
);

export const subscribers = sqliteTable("subscribers", {
  email: text("email").primaryKey(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
});

/** First-party interaction log, stored only in the shop's own SQLite database. */
export const analyticsEvents = sqliteTable(
  "analytics_events",
  {
    id: text("id").primaryKey(),
    visitorId: text("visitor_id").notNull(),
    sessionId: text("session_id").notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    event: text("event").notNull(),
    path: text("path").notNull().default(""),
    productId: text("product_id"),
    productName: text("product_name"),
    searchTerm: text("search_term"),
    details: text("details").notNull().default("{}"),
    durationMs: integer("duration_ms").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (table) => [
    index("analytics_visitor_idx").on(table.visitorId),
    index("analytics_user_created_idx").on(table.userId, table.createdAt),
    index("analytics_event_created_idx").on(table.event, table.createdAt),
    index("analytics_product_event_idx").on(table.productId, table.event),
  ]
);

/** Журналирует каждое изменение пользовательских контактов: старое/новое значение и автора. */
export const userProfileChanges = sqliteTable(
  "user_profile_changes",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    changedByUserId: text("changed_by_user_id").references(() => users.id, { onDelete: "set null" }),
    changedByName: text("changed_by_name").notNull(),
    changedByRole: text("changed_by_role").notNull(),
    source: text("source").notNull(),
    changes: text("changes").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (table) => [
    index("profile_changes_user_created_idx").on(table.userId, table.createdAt),
    index("profile_changes_actor_idx").on(table.changedByUserId, table.createdAt),
  ]
);
