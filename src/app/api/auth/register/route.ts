import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db, ensureDatabase } from "@/db";
import { analyticsEvents, users } from "@/db/schema";
import { createSession, hashPassword } from "@/lib/auth";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const fullName = clean(body.fullName, 120);
    const phone = clean(body.phone, 24);
    const email = clean(body.email, 120).toLowerCase();
    const analyticsVisitorId = clean(body.analyticsVisitorId, 64);
    const password = typeof body.password === "string" ? body.password : "";
    const phoneDigits = phone.replace(/\D/g, "");

    const errors: { field: string; message: string }[] = [];
    if (fullName.length < 3) errors.push({ field: "fullName", message: "Укажите ФИО полностью" });
    if (phoneDigits.length < 10 || phoneDigits.length > 15)
      errors.push({ field: "phone", message: "Укажите корректный телефон" });
    if (!EMAIL_RE.test(email)) errors.push({ field: "email", message: "Проверьте адрес почты" });
    if (password.length < 6)
      errors.push({ field: "password", message: "Пароль должен содержать минимум 6 символов" });
    if (body.agree !== true)
      errors.push({ field: "agree", message: "Нужно согласие с условиями" });
    if (errors.length) return NextResponse.json({ ok: false, errors }, { status: 400 });

    await ensureDatabase();
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      return NextResponse.json(
        { ok: false, errors: [{ field: "email", message: "Пользователь с такой почтой уже зарегистрирован" }] },
        { status: 409 }
      );
    }

    const id = randomUUID();
    const passwordHash = await hashPassword(password);
    await db.insert(users).values({ id, fullName, phone, email, passwordHash });
    if (/^[a-zA-Z0-9-]{16,64}$/.test(analyticsVisitorId)) {
      try {
        await db
          .update(analyticsEvents)
          .set({ userId: id })
          .where(and(eq(analyticsEvents.visitorId, analyticsVisitorId), isNull(analyticsEvents.userId)));
      } catch (error) {
        console.error("analytics_registration_link", error);
      }
    }
    await createSession(id);

    return NextResponse.json({
      ok: true,
      user: { id, fullName, phone, email, role: "customer" },
    });
  } catch (error) {
    console.error("register", error);
    return NextResponse.json(
      { ok: false, errors: [{ field: "form", message: "Не удалось создать аккаунт. Попробуйте ещё раз." }] },
      { status: 500 }
    );
  }
}
