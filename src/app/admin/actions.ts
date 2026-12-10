"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db, ensureDatabase } from "@/db";
import { orderItems as orderItemsTable, orders, orderStatusHistory, stockMovements } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { isOrderStatus } from "@/lib/order-status";

class StockError extends Error {}

export async function updateOrderStatus(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/login?next=/admin");

  const id = String(formData.get("id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 500);
  if (!id || !isOrderStatus(status)) return;

  await ensureDatabase();

  try {
    await db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, id)).limit(1);
      if (!order) return;

      if (order.status === status) {
        if (comment) {
          await tx.insert(orderStatusHistory).values({
            id: randomUUID(),
            orderId: order.id,
            fromStatus: order.status,
            toStatus: status,
            changedByUserId: user.id,
            changedByName: user.fullName,
            comment,
          });
        }
        return;
      }

      if (status === "cancelled" && !order.stockRestored) {
        const items = await tx
          .select()
          .from(orderItemsTable)
          .where(eq(orderItemsTable.orderId, order.id));
        for (const item of items) {
          await tx.run(sql`
            UPDATE product_variants
            SET stock = stock + ${item.qty}, in_stock = 1
            WHERE id = ${item.variantId}
          `);
          await tx.insert(stockMovements).values({
            id: randomUUID(),
            productId: item.productId,
            variantId: item.variantId,
            change: item.qty,
            reason: "cancel",
            orderId: order.id,
            comment: `Отмена заказа ${order.orderNumber}`,
          });
        }
      } else if (order.status === "cancelled" && status !== "cancelled") {
        const items = await tx
          .select()
          .from(orderItemsTable)
          .where(eq(orderItemsTable.orderId, order.id));
        for (const item of items) {
          const result = await tx.run(sql`
            UPDATE product_variants
            SET stock = stock - ${item.qty},
                in_stock = CASE WHEN stock - ${item.qty} > 0 THEN 1 ELSE 0 END
            WHERE id = ${item.variantId} AND stock >= ${item.qty}
          `);
          if (Number(result.rowsAffected) !== 1) throw new StockError();
          await tx.insert(stockMovements).values({
            id: randomUUID(),
            productId: item.productId,
            variantId: item.variantId,
            change: -item.qty,
            reason: "reopen",
            orderId: order.id,
            comment: `Возобновление заказа ${order.orderNumber}`,
          });
        }
      }

      await tx
        .update(orders)
        .set({ status, stockRestored: status === "cancelled" })
        .where(eq(orders.id, order.id));
      await tx.insert(orderStatusHistory).values({
        id: randomUUID(),
        orderId: order.id,
        fromStatus: order.status,
        toStatus: status,
        changedByUserId: user.id,
        changedByName: user.fullName,
        comment,
      });
    });
  } catch (error) {
    if (error instanceof StockError) redirect("/admin?error=stock");
    throw error;
  }

  revalidatePath("/admin");
  revalidatePath("/account");
  revalidatePath("/", "layout");
}
