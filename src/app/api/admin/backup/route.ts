import { NextResponse } from "next/server";
import { databasePath, ensureDatabase } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { downloadDatabaseBackup } from "@/lib/backup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  if (!databasePath) {
    return NextResponse.json(
      { ok: false, message: "Создайте backup удалённой базы в панели провайдера libSQL." },
      { status: 501 }
    );
  }

  try {
    await ensureDatabase();
    const backup = await downloadDatabaseBackup();
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    return new NextResponse(new Uint8Array(backup), {
      headers: {
        "Content-Type": "application/vnd.sqlite3",
        "Content-Disposition": `attachment; filename="caesar-${stamp}.db"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("database_backup", error);
    return NextResponse.json(
      { ok: false, message: "Не удалось создать резервную копию." },
      { status: 500 }
    );
  }
}
