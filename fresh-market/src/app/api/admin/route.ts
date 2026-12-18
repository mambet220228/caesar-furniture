import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db, sqlite } from '@/db';
import { ensureSeed } from '@/db/seed';
import { categories, orderItems, orders, products, stockMovements, orderStatusHistory } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { z } from 'zod';
export const runtime = 'nodejs';
export async function GET() {
  ensureSeed(); const user = await getCurrentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Требуется вход администратора' }, { status: 403 });
  const allOrders = db.select().from(orders).orderBy(desc(orders.createdAt)).all().map(order => ({ ...order, items: db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).all() }));
  const inventory = db.select({ id: stockMovements.id, productName: products.name, deltaMilli: stockMovements.deltaMilli, reason: stockMovements.reason, createdAt: stockMovements.createdAt, orderId: stockMovements.orderId }).from(stockMovements).innerJoin(products, eq(stockMovements.productId, products.id)).orderBy(desc(stockMovements.createdAt)).limit(100).all();
  return NextResponse.json({ products: db.select().from(products).all(), categories: db.select().from(categories).all(), orders: allOrders, inventory });
}
export async function PATCH(request: Request) {
  const user = await getCurrentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Требуется вход администратора' }, { status: 403 });
  const parsed = z.object({ orderId: z.string(), status: z.enum(['new','confirmed','packing','ready','delivered','cancelled']) }).safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Некорректный статус' }, { status: 400 });
  try { sqlite.transaction(() => {
    const order = db.select().from(orders).where(eq(orders.id, parsed.data.orderId)).get(); if (!order) throw new Error('Заказ не найден');
    if (order.status === 'cancelled' && parsed.data.status !== 'cancelled') throw new Error('Отменённый заказ нельзя возобновить автоматически');
    if (order.status === 'delivered' && parsed.data.status === 'cancelled') throw new Error('Доставленный заказ нельзя отменить через демо-панель');
    if (order.status !== 'cancelled' && parsed.data.status === 'cancelled') {
      const items = db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).all(); const now = Math.floor(Date.now()/1000);
      for (const item of items) { const p = db.select().from(products).where(eq(products.id, item.productId)).get(); if (!p) continue;
        db.update(products).set({ stockMilli: p.stockMilli + item.quantityMilli, updatedAt: now }).where(eq(products.id,p.id)).run();
        db.insert(stockMovements).values({ id: randomUUID(), productId: p.id, orderId: order.id, deltaMilli: item.quantityMilli, reason: 'Возврат при отмене заказа', createdAt: now }).run();
      }
    }
    if (order.status !== parsed.data.status) {
      db.update(orders).set({ status: parsed.data.status }).where(eq(orders.id, order.id)).run();
      db.insert(orderStatusHistory).values({ id: randomUUID(), orderId: order.id, status: parsed.data.status, note: `Статус изменён администратором: ${user.email}`, createdAt: Math.floor(Date.now()/1000) }).run();
    }
  })(); return NextResponse.json({ ok: true }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Ошибка обновления' }, { status: 400 }); }
}
