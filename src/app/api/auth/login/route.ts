import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDatabase } from "@/db";
import { users } from "@/db/schema";
import { createSession, verifyPassword } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 120) : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) {
      return NextResponse.json(
        { ok: false, errors: [{ field: "form", message: "Введите почту и пароль" }] },
        { status: 400 }
      );
    }

    await ensureDatabase();
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json(
        { ok: false, errors: [{ field: "form", message: "Неверная почта или пароль" }] },
        { status: 401 }
      );
    }

    await createSession(user.id);
    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("login", error);
    return NextResponse.json(
      { ok: false, errors: [{ field: "form", message: "Не удалось войти. Попробуйте ещё раз." }] },
      { status: 500 }
    );
  }
}
