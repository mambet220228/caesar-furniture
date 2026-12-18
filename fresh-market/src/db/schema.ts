import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(), slug: text('slug').notNull().unique(), name: text('name').notNull(),
  emoji: text('emoji').notNull().default('leaf'), sortOrder: integer('sort_order').notNull().default(0),
});
export const products = sqliteTable('products', {
  id: text('id').primaryKey(), slug: text('slug').notNull().unique(), categoryId: text('category_id').notNull().references(() => categories.id),
  name: text('name').notNull(), description: text('description').notNull(), priceKopecks: integer('price_kopecks').notNull(), compareAtKopecks: integer('compare_at_kopecks'),
  unit: text('unit').notNull(), stockMilli: integer('stock_milli').notNull().default(0), color: text('color').notNull().default('mint'),
  emoji: text('emoji').notNull().default('leaf'), badge: text('badge'), isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  isPromotion: integer('is_promotion', { mode: 'boolean' }).notNull().default(false), createdAt: integer('created_at').notNull(), updatedAt: integer('updated_at').notNull(),
});
export const users = sqliteTable('users', {
  id: text('id').primaryKey(), email: text('email').notNull().unique(), name: text('name').notNull(), passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('customer'), createdAt: integer('created_at').notNull(),
});
export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(), tokenHash: text('token_hash').notNull().unique(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), expiresAt: integer('expires_at').notNull(),
});
export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(), orderNumber: text('order_number').notNull().unique(), userId: text('user_id').references(() => users.id), customerName: text('customer_name').notNull(),
  phone: text('phone').notNull(), email: text('email').notNull(), method: text('method').notNull(), address: text('address'), deliverySlot: text('delivery_slot'),
  comment: text('comment'), subtotalKopecks: integer('subtotal_kopecks').notNull(), deliveryKopecks: integer('delivery_kopecks').notNull(), totalKopecks: integer('total_kopecks').notNull(),
  status: text('status').notNull().default('new'), createdAt: integer('created_at').notNull(),
});
export const orderItems = sqliteTable('order_items', {
  id: text('id').primaryKey(), orderId: text('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }), productId: text('product_id').notNull().references(() => products.id),
  productName: text('product_name').notNull(), unit: text('unit').notNull(), quantityMilli: integer('quantity_milli').notNull(), unitPriceKopecks: integer('unit_price_kopecks').notNull(), totalKopecks: integer('total_kopecks').notNull(),
});
export const stockMovements = sqliteTable('stock_movements', {
  id: text('id').primaryKey(), productId: text('product_id').notNull().references(() => products.id), orderId: text('order_id').references(() => orders.id), deltaMilli: integer('delta_milli').notNull(), reason: text('reason').notNull(), createdAt: integer('created_at').notNull(),
});

export const orderStatusHistory = sqliteTable('order_status_history', {
  id: text('id').primaryKey(), orderId: text('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }), status: text('status').notNull(), note: text('note'), createdAt: integer('created_at').notNull(),
});
