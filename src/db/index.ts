import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createClient, type Client } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { CATEGORIES, PRODUCTS } from "@/lib/products";
import { PROMOTIONS } from "@/lib/promotions";
import { hashPassword } from "@/lib/password";
import * as schema from "@/db/schema";

const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const configuredAdminPassword = process.env.ADMIN_PASSWORD;
const ADMIN_EMAIL = configuredAdminEmail || "admin@caesar.ru";
const ADMIN_PASSWORD = configuredAdminPassword || "CaesarAdmin2026!";

function defaultDatabaseUrl() {
  if (process.platform === "win32") {
    const localAppData =
      process.env.LOCALAPPDATA ??
      path.join(process.env.USERPROFILE ?? process.cwd(), "AppData", "Local");
    const target = path.join(localAppData, "CAESARFURNITURE", "caesar.db");
    const legacy = path.join(process.cwd(), "data", "caesar.db");
    if (!existsSync(target) && existsSync(legacy)) {
      mkdirSync(path.dirname(target), { recursive: true });
      copyFileSync(legacy, target);
    }
    return pathToFileURL(target).href;
  }
  return pathToFileURL(path.join(process.cwd(), "data", "caesar.db")).href;
}

const configuredUrl = process.env.DATABASE_URL?.trim();
if (configuredUrl && !/^(file:|libsql:|https:)/.test(configuredUrl)) {
  throw new Error("DATABASE_URL must start with file:, libsql:, or https:.");
}
const databaseUrl = configuredUrl || defaultDatabaseUrl();
const databaseAuthToken =
  process.env.TURSO_AUTH_TOKEN?.trim() || process.env.DATABASE_AUTH_TOKEN?.trim();

function validateHostedConfiguration() {
  if (process.env.VERCEL !== "1") return;
  const missing = [
    !configuredUrl || configuredUrl.startsWith("file:") ? "DATABASE_URL (remote libSQL URL)" : "",
    !databaseAuthToken ? "TURSO_AUTH_TOKEN" : "",
    !configuredAdminEmail ? "ADMIN_EMAIL" : "",
    !configuredAdminPassword || configuredAdminPassword.length < 12 ? "ADMIN_PASSWORD (at least 12 characters)" : "",
  ].filter(Boolean);
  if (missing.length) {
    throw new Error(`Missing or invalid Vercel environment variables: ${missing.join(", ")}.`);
  }
}

export const databasePath = databaseUrl.startsWith("file:")
  ? fileURLToPath(databaseUrl)
  : null;

if (databaseUrl.startsWith("file:")) {
  mkdirSync(path.dirname(fileURLToPath(databaseUrl)), { recursive: true });
}

export const client: Client = createClient({
  url: databaseUrl,
  ...(databaseAuthToken ? { authToken: databaseAuthToken } : {}),
});
export const db = drizzle(client, { schema });

let ready: Promise<void> | null = null;

async function createTables() {
  await client.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer',
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      short TEXT NOT NULL DEFAULT '',
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category_id TEXT NOT NULL REFERENCES categories(id),
      name TEXT NOT NULL,
      price_kopecks INTEGER NOT NULL,
      old_price_kopecks INTEGER,
      description TEXT NOT NULL,
      story TEXT NOT NULL DEFAULT '',
      composition TEXT NOT NULL,
      care TEXT NOT NULL,
      width INTEGER NOT NULL,
      depth INTEGER NOT NULL,
      height INTEGER NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      cutout_image TEXT NOT NULL DEFAULT '',
      pairs TEXT NOT NULL DEFAULT '[]',
      is_new INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS products_category_idx ON products(category_id);

    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      color_hex TEXT NOT NULL,
      price_delta INTEGER NOT NULL DEFAULT 0,
      in_stock INTEGER NOT NULL DEFAULT 1,
      stock INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS product_variants_product_idx ON product_variants(product_id);

    CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      alt TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS product_images_product_idx ON product_images(product_id);

    CREATE TABLE IF NOT EXISTS promotions (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      badge TEXT NOT NULL DEFAULT '',
      discount_label TEXT NOT NULL DEFAULT '',
      terms TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      starts_at TEXT,
      ends_at TEXT
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL UNIQUE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      customer TEXT NOT NULL,
      delivery TEXT NOT NULL,
      payment TEXT NOT NULL,
      comment TEXT NOT NULL DEFAULT '',
      items TEXT NOT NULL,
      promo TEXT,
      subtotal INTEGER NOT NULL,
      discount INTEGER NOT NULL DEFAULT 0,
      shipping INTEGER NOT NULL DEFAULT 0,
      services INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      stock_restored INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id);

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      variant_id TEXT NOT NULL,
      name TEXT NOT NULL,
      variant_name TEXT NOT NULL,
      qty INTEGER NOT NULL,
      price_kopecks INTEGER NOT NULL,
      sum_kopecks INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);

    CREATE TABLE IF NOT EXISTS order_status_history (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      from_status TEXT,
      to_status TEXT NOT NULL,
      changed_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      changed_by_name TEXT NOT NULL DEFAULT 'Система',
      comment TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS order_status_history_order_idx ON order_status_history(order_id);
    CREATE INDEX IF NOT EXISTS order_status_history_created_idx ON order_status_history(created_at);

    CREATE TABLE IF NOT EXISTS stock_movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      variant_id TEXT NOT NULL,
      change INTEGER NOT NULL,
      reason TEXT NOT NULL,
      order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
      comment TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS stock_movements_variant_idx ON stock_movements(variant_id);
    CREATE INDEX IF NOT EXISTS stock_movements_created_idx ON stock_movements(created_at);

    CREATE TABLE IF NOT EXISTS subscribers (
      email TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      visitor_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
      event TEXT NOT NULL,
      path TEXT NOT NULL DEFAULT '',
      product_id TEXT,
      product_name TEXT,
      search_term TEXT,
      details TEXT NOT NULL DEFAULT '{}',
      duration_ms INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS analytics_visitor_idx ON analytics_events(visitor_id);
    CREATE INDEX IF NOT EXISTS analytics_user_created_idx ON analytics_events(user_id, created_at);
    CREATE INDEX IF NOT EXISTS analytics_event_created_idx ON analytics_events(event, created_at);
    CREATE INDEX IF NOT EXISTS analytics_product_event_idx ON analytics_events(product_id, event);

    CREATE TABLE IF NOT EXISTS user_profile_changes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      changed_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      changed_by_name TEXT NOT NULL,
      changed_by_role TEXT NOT NULL,
      source TEXT NOT NULL,
      changes TEXT NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS profile_changes_user_created_idx ON user_profile_changes(user_id, created_at);
    CREATE INDEX IF NOT EXISTS profile_changes_actor_idx ON user_profile_changes(changed_by_user_id, created_at);
  `);
}

/** Добавляет колонки в уже существующую локальную базу без потери данных. */
async function ensureColumn(table: string, column: string, definition: string) {
  const rows = await client.execute(`PRAGMA table_info(${table})`);
  if (rows.rows.some((row) => row.name === column)) return false;
  await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  return true;
}

async function migrateExistingDatabase() {
  await ensureColumn("users", "city", "TEXT NOT NULL DEFAULT ''");
  await ensureColumn("users", "address", "TEXT NOT NULL DEFAULT ''");
  const addedCategoryShort = await ensureColumn("categories", "short", "TEXT NOT NULL DEFAULT ''");
  const addedCutout = await ensureColumn("products", "cutout_image", "TEXT NOT NULL DEFAULT ''");
  const addedPairs = await ensureColumn("products", "pairs", "TEXT NOT NULL DEFAULT '[]'");
  await ensureColumn("products", "story", "TEXT NOT NULL DEFAULT ''");
  const addedStockRestored = await ensureColumn("orders", "stock_restored", "INTEGER NOT NULL DEFAULT 0");

  if (addedCategoryShort) {
    for (const category of CATEGORIES) {
      await client.execute({
        sql: "UPDATE categories SET short = ? WHERE id = ? AND (short = '' OR short IS NULL)",
        args: [category.short, category.id],
      });
    }
  }

  if (addedCutout || addedPairs) {
    for (const product of PRODUCTS) {
      await client.execute({
        sql: `UPDATE products
              SET cutout_image = CASE WHEN ? = 1 AND (cutout_image = '' OR cutout_image IS NULL) THEN ? ELSE cutout_image END,
                  pairs = CASE WHEN ? = 1 AND (pairs = '[]' OR pairs IS NULL) THEN ? ELSE pairs END
              WHERE id = ?`,
        args: [
          addedCutout ? 1 : 0,
          product.cutoutImage,
          addedPairs ? 1 : 0,
          JSON.stringify(product.pairs ?? []),
          product.id,
        ],
      });
    }
  }

  if (addedStockRestored) {
    await client.execute("UPDATE orders SET stock_restored = 1 WHERE status = 'cancelled'");
  }

  await client.execute(`
    INSERT INTO order_status_history (id, order_id, from_status, to_status, changed_by_name, comment, created_at)
    SELECT lower(hex(randomblob(16))), id, NULL, status, 'Система', 'Перенесено из предыдущей версии', created_at
    FROM orders
    WHERE NOT EXISTS (SELECT 1 FROM order_status_history h WHERE h.order_id = orders.id)
  `);
}

async function seedCatalog() {
  await db
    .insert(schema.categories)
    .values(
      CATEGORIES.map((category, index) => ({
        id: category.id,
        name: category.name,
        short: category.short,
        slug: category.id,
        description: category.description,
        image: category.image,
        sortOrder: index,
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(schema.products)
    .values(
      PRODUCTS.map((product) => ({
        id: product.id,
        slug: product.slug,
        categoryId: product.category,
        name: product.name,
        priceKopecks: product.priceKopecks,
        oldPriceKopecks: product.oldPriceKopecks ?? null,
        description: product.description,
        story: product.story ?? "",
        composition: product.composition,
        care: product.care,
        width: product.dimensions.width,
        depth: product.dimensions.depth,
        height: product.dimensions.height,
        tags: JSON.stringify(product.tags),
        cutoutImage: product.cutoutImage,
        pairs: JSON.stringify(product.pairs ?? []),
        isNew: product.isNew ?? false,
        createdAt: product.createdAt,
        sortOrder: product.order,
      }))
    )
    .onConflictDoNothing();

  const variantRows = PRODUCTS.flatMap((product) =>
    product.variants.map((variant, index) => ({
      id: `${product.id}:${variant.id}`,
      productId: product.id,
      name: variant.name,
      colorHex: variant.colorHex,
      priceDelta: variant.priceDelta,
      inStock: variant.inStock,
      stock: variant.stock ?? (variant.inStock ? 1 : 0),
      sortOrder: index,
    }))
  );
  await db.insert(schema.productVariants).values(variantRows).onConflictDoNothing();

  const imageRows = PRODUCTS.flatMap((product) =>
    product.images.map((url, index) => ({
      id: `${product.id}:${index}`,
      productId: product.id,
      url,
      alt: product.imageAlts[index] ?? product.name,
      sortOrder: index,
    }))
  );
  await db.insert(schema.productImages).values(imageRows).onConflictDoNothing();

  await db.insert(schema.promotions).values(PROMOTIONS).onConflictDoNothing();
}

async function seedAdmin() {
  const [existing] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, ADMIN_EMAIL))
    .limit(1);
  if (existing) return;

  await db
    .insert(schema.users)
    .values({
      id: "caesar-admin",
      fullName: "Администратор CAESAR FURNITURE",
      phone: "+7 (926) 556-46-16",
      email: ADMIN_EMAIL,
      passwordHash: await hashPassword(ADMIN_PASSWORD),
      role: "admin",
    })
    .onConflictDoNothing();
}

/** Идемпотентная инициализация SQLite и начального каталога. */
export function ensureDatabase(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      validateHostedConfiguration();
      await createTables();
      await migrateExistingDatabase();
      await seedCatalog();
      await seedAdmin();
    })().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}
