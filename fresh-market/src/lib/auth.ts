import 'server-only';
import { cookies } from 'next/headers';
import { and, eq, gt } from 'drizzle-orm';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { db } from '@/db';
import { sessions, users } from '@/db/schema';
import { ensureSeed } from '@/db/seed';

const COOKIE = 'sosedi_session';
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export async function createSession(userId: string) {
  ensureSeed();
  const token = randomBytes(32).toString('hex');
  db.insert(sessions).values({ id: randomUUID(), tokenHash: hash(token), userId, expiresAt: Math.floor(Date.now()/1000) + 60*60*24*14 }).run();
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60*60*24*14 });
}
export async function getCurrentUser() {
  ensureSeed();
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const result = db.select({ id: users.id, name: users.name, email: users.email, role: users.role }).from(sessions).innerJoin(users, eq(sessions.userId, users.id)).where(and(eq(sessions.tokenHash, hash(token)), gt(sessions.expiresAt, Math.floor(Date.now()/1000)))).get();
  return result || null;
}
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db.delete(sessions).where(eq(sessions.tokenHash, hash(token))).run();
  jar.delete(COOKIE);
}
