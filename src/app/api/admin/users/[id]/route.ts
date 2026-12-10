import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { updateProfileRecord } from "@/lib/profile-update";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentUser();
  if (!actor || actor.role !== "admin") {
    return NextResponse.json({ ok: false, message: "Требуется вход администратора." }, { status: 403 });
  }
  try {
    const { id } = await params;
    const result = await updateProfileRecord({
      targetId: id,
      actor,
      source: "admin",
      input: await req.json(),
    });
    if (!result.ok) return NextResponse.json(result, { status: result.status });
    return NextResponse.json({ ok: true, changed: result.changed });
  } catch (error) {
    console.error("admin_user_profile_update", error);
    return NextResponse.json({ ok: false, message: "Не удалось изменить данные пользователя." }, { status: 503 });
  }
}
