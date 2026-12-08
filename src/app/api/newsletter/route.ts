import { NextResponse } from "next/server";
import { db, ensureDatabase } from "@/db";
import { subscribers } from "@/db/schema";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 120) : "";
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ ok: false, error: "Проверьте адрес почты" }, { status: 400 });
    }

    await ensureDatabase();
    await db.insert(subscribers).values({ email }).onConflictDoNothing();
    return NextResponse.json({ ok: true, persisted: true });
  } catch (error) {
    console.error("newsletter", error);
    return NextResponse.json(
      { ok: false, error: "Не удалось сохранить подписку. Попробуйте позже." },
      { status: 500 }
    );
  }
}
