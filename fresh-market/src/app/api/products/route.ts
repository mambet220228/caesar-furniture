import { NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { db, sqlite } from '@/db';
import { ensureSeed } from '@/db/seed';
import { categories, products, stockMovements } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
export const runtime = 'nodejs';
export async function GET() { ensureSeed(); return NextResponse.json({ products: db.select().from(products).where(eq(products.isActive, true)).orderBy(asc(products.name)).all(), categories: db.select().from(categories).orderBy(asc(categories.sortOrder)).all() }); }
const productInput = z.object({ name: z.string().min(2).max(120), slug: z.string().min(2).max(140).regex(/^[a-z0-9-]+$/), categoryId: z.string(), description: z.string().max(700), priceKopecks: z.number().int().min(0), unit: z.string().min(1).max(30), stockMilli: z.number().int().min(0), emoji: z.string().max(8).default('🥬'), color: z.string().max(30).default('mint'), badge: z.string().max(30).nullable().optional() });
export async function POST(request: Request) {
  const user = await getCurrentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Требуется вход администратора' }, { status: 403 });
  const parsed = productInput.safeParse(await request.json()); if (!parsed.success) return NextResponse.json({ error: 'Проверьте поля товара' }, { status: 400 });
  const d = parsed.data; const now = Math.floor(Date.now()/1000);
  try { const id = randomUUID(); sqlite.transaction(() => { db.insert(products).values({ id, ...d, isActive: true, isPromotion: Boolean(d.badge?.startsWith('−')), createdAt: now, updatedAt: now }).run(); if (d.stockMilli > 0) db.insert(stockMovements).values({ id: randomUUID(), productId: id, deltaMilli: d.stockMilli, reason: 'Начальный остаток при создании товара', createdAt: now }).run(); })(); return NextResponse.json({ ok: true }); }
  catch { return NextResponse.json({ error: 'Не удалось сохранить: проверьте уникальность slug и категорию' }, { status: 409 }); }
}
export async function PATCH(request: Request) {
  const user = await getCurrentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Требуется вход администратора' }, { status: 403 });
  const schema = z.object({ id: z.string(), priceKopecks: z.number().int().min(0).optional(), stockMilli: z.number().int().min(0).optional(), isActive: z.boolean().optional(), badge: z.string().nullable().optional() });
  const parsed = schema.safeParse(await request.json()); if (!parsed.success) return NextResponse.json({ error: 'Некорректные данные' }, { status: 400 });
  const { id, ...fields } = parsed.data; const existing = db.select().from(products).where(eq(products.id, id)).get(); if (!existing) return NextResponse.json({ error: 'Товар не найден' }, { status: 404 });
  const now = Math.floor(Date.now()/1000); sqlite.transaction(() => { db.update(products).set({ ...fields, isPromotion: fields.badge !== undefined ? Boolean(fields.badge?.startsWith('−')) : undefined, updatedAt: now }).where(eq(products.id, id)).run(); if (fields.stockMilli !== undefined && fields.stockMilli !== existing.stockMilli) db.insert(stockMovements).values({ id: randomUUID(), productId: id, deltaMilli: fields.stockMilli - existing.stockMilli, reason: 'Корректировка остатка администратором', createdAt: now }).run(); })();
  return NextResponse.json({ ok: true });
}
