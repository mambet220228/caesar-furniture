import { client, ensureDatabase } from "@/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDatabase();
    await client.execute("SELECT 1");
    return Response.json({ ok: true, database: "sqlite_connected" });
  } catch (error) {
    console.error("health", error);
    return Response.json({ ok: false, database: "unavailable" }, { status: 500 });
  }
}
