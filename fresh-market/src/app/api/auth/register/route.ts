import { NextResponse } from 'next/server';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { createSession } from '@/lib/auth';
import { ensureSeed } from '@/db/seed';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  ensureSeed();
  const parsed = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(120), password: z.string().min(8).max(100) }).safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Введите имя, корректную почту и пароль от 8 символов' }, { status: 400 });
  const email = parsed.data.email.toLowerCase(); if (db.select().from(users).where(eq(users.email, email)).get()) return NextResponse.json({ error: 'Аккаунт с такой почтой уже существует' }, { status: 409 });
  const id = randomUUID(); db.insert(users).values({ id, name: parsed.data.name, email, passwordHash: await bcrypt.hash(parsed.data.password, 12), role: 'customer', createdAt: Math.floor(Date.now()/1000) }).run();
  await createSession(id); return NextResponse.json({ ok: true });
}
