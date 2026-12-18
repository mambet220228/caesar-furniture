import 'server-only';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import * as schema from './schema';

const dbPath = resolve(process.cwd(), 'data', 'sosedi.db');
mkdirSync(dirname(dbPath), { recursive: true });
const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');
sqlite.exec(`
CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, emoji TEXT NOT NULL DEFAULT 'leaf', sort_order INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, category_id TEXT NOT NULL REFERENCES categories(id), name TEXT NOT NULL, description TEXT NOT NULL, price_kopecks INTEGER NOT NULL CHECK(price_kopecks >= 0), compare_at_kopecks INTEGER, unit TEXT NOT NULL, stock_milli INTEGER NOT NULL DEFAULT 0 CHECK(stock_milli >= 0), color TEXT NOT NULL DEFAULT 'mint', emoji TEXT NOT NULL DEFAULT 'leaf', badge TEXT, is_active INTEGER NOT NULL DEFAULT 1, is_promotion INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS products_category_active_idx ON products(category_id, is_active);
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'customer', created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, order_number TEXT NOT NULL UNIQUE, user_id TEXT REFERENCES users(id), customer_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, method TEXT NOT NULL, address TEXT, delivery_slot TEXT, comment TEXT, subtotal_kopecks INTEGER NOT NULL, delivery_kopecks INTEGER NOT NULL, total_kopecks INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS order_items (id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, product_id TEXT NOT NULL REFERENCES products(id), product_name TEXT NOT NULL, unit TEXT NOT NULL, quantity_milli INTEGER NOT NULL, unit_price_kopecks INTEGER NOT NULL, total_kopecks INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS order_status_history (id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, status TEXT NOT NULL, note TEXT, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS stock_movements (id TEXT PRIMARY KEY, product_id TEXT NOT NULL REFERENCES products(id), order_id TEXT REFERENCES orders(id), delta_milli INTEGER NOT NULL, reason TEXT NOT NULL, created_at INTEGER NOT NULL);
`);
const productColumns = sqlite.pragma('table_info(products)') as { name: string }[];
if (!productColumns.some(column => column.name === 'compare_at_kopecks')) {
  sqlite.exec('ALTER TABLE products ADD COLUMN compare_at_kopecks INTEGER');
}
export const db = drizzle(sqlite, { schema });
export { sqlite, dbPath };
