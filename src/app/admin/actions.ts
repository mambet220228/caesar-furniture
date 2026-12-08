"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, ensureDatabase } from "@/db";
import { orders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { isOrderStatus } from "@/lib/order-status";

export async function updateOrderStatus(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/login?next=/admin");

  const id = String(formData.get("id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  if (!id || !isOrderStatus(status)) return;

  await ensureDatabase();
  await db.update(orders).set({ status }).where(eq(orders.id, id));
  revalidatePath("/admin");
}
