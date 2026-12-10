"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, ensureDatabase } from "@/db";
import { sessions, users } from "@/db/schema";
import { createSession, getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";

export interface PasswordFormState {
  error?: string;
  success?: string;
}

export async function changePassword(
  _prevState: PasswordFormState,
  formData: FormData
): Promise<PasswordFormState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/login?next=/admin/settings");

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (newPassword.length < 8) return { error: "Новый пароль должен содержать минимум 8 символов." };
  if (newPassword !== confirmPassword) return { error: "Пароли не совпадают." };
  if (newPassword === currentPassword) return { error: "Новый пароль должен отличаться от текущего." };

  await ensureDatabase();
  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!row || !(await verifyPassword(currentPassword, row.passwordHash))) {
    return { error: "Текущий пароль указан неверно." };
  }

  const passwordHash = await hashPassword(newPassword);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash }).where(eq(users.id, user.id));
    await tx.delete(sessions).where(eq(sessions.userId, user.id));
  });
  await createSession(user.id);
  revalidatePath("/admin");
  revalidatePath("/account");

  return { success: "Пароль изменён. Все предыдущие сессии завершены." };
}
