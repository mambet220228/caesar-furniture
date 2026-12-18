import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
export const runtime = 'nodejs';
export async function GET() {
  const archive = await readFile(join(process.cwd(), 'public', 'downloads', 'sosedi-market-source.zip'));
  return new Response(archive, { headers: { 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="sosedi-market-source.zip"', 'Cache-Control': 'no-store' } });
}
