import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db, sqlite } from '@/db';
import { ensureSeed } from '@/db/seed';
import { orders, orderItems, products, stockMovements, orderStatusHistory } from '@/db/schema';
import { productTotal } from '@/lib/types';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { DELIVERY_FEE_KOPECKS, DELIVERY_FREE_FROM_KOPECKS } from '@/lib/store-settings';
export const runtime = 'nodejs';
const inputSchema = z.object({ customerName: z.string().trim().min(2).max(100), phone: z.string().trim().min(7).max(30), email: z.string().trim().email().max(120), method: z.enum(['delivery','pickup']), address: z.string().max(250).optional(), deliverySlot: z.string().max(100).optional(), comment: z.string().max(500).optional(), items: z.array(z.object({ productId: z.string(), qtyMilli: z.number().int().positive().max(100000) })).min(1).max(60) });
export async function POST(request: Request) {
  ensureSeed(); const parsed = inputSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Проверьте данные заказа' }, { status: 400 });
  const d = parsed.data; const currentUser = await getCurrentUser(); if (d.method === 'delivery' && !d.address?.trim()) return NextResponse.json({ error: 'Укажите адрес доставки' }, { status: 400 });
  const requestItems = new Map<string, number>(); for (const item of d.items) requestItems.set(item.productId, (requestItems.get(item.productId) || 0) + item.qtyMilli);
  try {
    const result = sqlite.transaction(() => {
      const itemRows = [...requestItems.entries()].map(([id, qtyMilli]) => {
        const product = db.select().from(products).where(eq(products.id, id)).get();
        if (!product || !product.isActive || product.stockMilli < qtyMilli) throw new Error(`Недостаточно остатка: ${product?.name || 'товар'}`);
        const step = /кг|л/.test(product.unit) ? 100 : 1000;
        if (qtyMilli % step !== 0) throw new Error(`Неверный шаг количества для ${product.name}`);
        const amount = productTotal(product.priceKopecks, qtyMilli);
        return { product, qtyMilli, amount };
      });
      const subtotal = itemRows.reduce((sum, row) => sum + row.amount, 0);
      const delivery = d.method === 'delivery' && subtotal < DELIVERY_FREE_FROM_KOPECKS ? DELIVERY_FEE_KOPECKS : 0;
      const id = randomUUID(); const orderNumber = `SM-${new Date().toISOString().slice(2,10).replaceAll('-','')}-${Math.floor(1000+Math.random()*9000)}`; const now = Math.floor(Date.now()/1000);
      db.insert(orders).values({ id, orderNumber, userId: currentUser?.id || null, customerName: d.customerName, phone: d.phone, email: d.email, method: d.method, address: d.method === 'delivery' ? d.address : null, deliverySlot: d.deliverySlot || null, comment: d.comment || null, subtotalKopecks: subtotal, deliveryKopecks: delivery, totalKopecks: subtotal + delivery, status: 'new', createdAt: now }).run();
      db.insert(orderStatusHistory).values({ id: randomUUID(), orderId: id, status: 'new', note: 'Заказ создан', createdAt: now }).run();
      for (const row of itemRows) {
        db.insert(orderItems).values({ id: randomUUID(), orderId: id, productId: row.product.id, productName: row.product.name, unit: row.product.unit, quantityMilli: row.qtyMilli, unitPriceKopecks: row.product.priceKopecks, totalKopecks: row.amount }).run();
        db.update(products).set({ stockMilli: row.product.stockMilli - row.qtyMilli, updatedAt: now }).where(eq(products.id, row.product.id)).run();
        db.insert(stockMovements).values({ id: randomUUID(), productId: row.product.id, orderId: id, deltaMilli: -row.qtyMilli, reason: 'Заказ создан', createdAt: now }).run();
      }
      return { orderNumber, totalKopecks: subtotal + delivery };
    })();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Не удалось оформить заказ' }, { status: 409 }); }
}
