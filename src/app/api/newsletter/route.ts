import { NextResponse } from "next/server";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Некорректный запрос" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().slice(0, 120) : "";
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ ok: false, error: "Проверьте адрес почты" }, { status: 400 });
  }

  let persisted = false;
  try {
    const { pool } = await import("@/db");
    if (!pool) throw new Error("database_not_configured");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS demo_subscribers (
        email TEXT PRIMARY KEY,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await pool.query(
      "INSERT INTO demo_subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING",
      [email.toLowerCase()]
    );
    persisted = true;
  } catch {
    persisted = false;
  }

  // Честно: демонстрационная подписка, реальной рассылки нет.
  return NextResponse.json({ ok: true, demo: true, persisted });
}
