import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { createSession } from '@/lib/auth';
import { ensureSeed } from '@/db/seed';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  ensureSeed();
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Проверьте почту и пароль' }, { status: 400 });
  const user = db.select().from(users).where(eq(users.email, parsed.data.email.toLowerCase())).get();
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return NextResponse.json({ error: 'Неверная почта или пароль' }, { status: 401 });
  await createSession(user.id); return NextResponse.json({ ok: true, role: user.role });
}
