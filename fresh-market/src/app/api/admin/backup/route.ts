import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getCurrentUser } from '@/lib/auth';
import { sqlite } from '@/db';
export const runtime = 'nodejs';
export async function GET() {
  const user = await getCurrentUser();
  if (user?.role !== 'admin') return NextResponse.json({ error: 'Требуется вход администратора' }, { status: 403 });
  const snapshot = join(tmpdir(), `sosedi-backup-${randomUUID()}.db`);
  try {
    await sqlite.backup(snapshot);
    const bytes = await readFile(snapshot);
    return new Response(bytes, { headers: { 'Content-Type': 'application/vnd.sqlite3', 'Content-Disposition': 'attachment; filename="sosedi-backup.db"', 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Не удалось создать согласованную копию базы данных' }, { status: 500 });
  } finally {
    await rm(snapshot, { force: true }).catch(() => undefined);
  }
}
