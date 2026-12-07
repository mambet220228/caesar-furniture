import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Демонстрационные таблицы. API-маршруты создают их автоматически
 * (CREATE TABLE IF NOT EXISTS), схема держится в паритете для
 * прозрачности и совместимости с `drizzle-kit push`.
 */
export const demoOrders = pgTable("demo_orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  customer: jsonb("customer").notNull(),
  delivery: jsonb("delivery").notNull(),
  payment: text("payment").notNull(),
  comment: text("comment").notNull().default(""),
  items: jsonb("items").notNull(),
  promo: text("promo"),
  subtotal: integer("subtotal").notNull(),
  discount: integer("discount").notNull(),
  shipping: integer("shipping").notNull(),
  services: integer("services").notNull().default(0),
  total: integer("total").notNull(),
  demo: boolean("demo").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const demoSubscribers = pgTable("demo_subscribers", {
  email: text("email").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
