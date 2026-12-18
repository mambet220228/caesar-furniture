import 'server-only';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureSeed } from '@/db/seed';
import { categories, products, orders } from '@/db/schema';
import type { Product } from './types';

export function getProducts(): Product[] { ensureSeed(); return db.select().from(products).where(eq(products.isActive, true)).orderBy(asc(products.name)).all() as Product[]; }
export function getProduct(slug: string): Product | undefined { ensureSeed(); return db.select().from(products).where(eq(products.slug, slug)).get() as Product | undefined; }
export function getCategories() { ensureSeed(); return db.select().from(categories).orderBy(asc(categories.sortOrder)).all(); }
export function getOrders() { ensureSeed(); return db.select().from(orders).orderBy(desc(orders.createdAt)).all(); }
