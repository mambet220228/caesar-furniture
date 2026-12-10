import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { updateProfileRecord } from "@/lib/profile-update";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  const actor = await getCurrentUser();
  if (!actor) return NextResponse.json({ ok: false, message: "Войдите в аккаунт." }, { status: 401 });
  try {
    const result = await updateProfileRecord({
      targetId: actor.id,
      actor,
      source: "self",
      input: await req.json(),
    });
    if (!result.ok) return NextResponse.json(result, { status: result.status });
    return NextResponse.json({ ok: true, changed: result.changed });
  } catch (error) {
    console.error("account_profile_update", error);
    return NextResponse.json({ ok: false, message: "Не удалось сохранить профиль. Попробуйте ещё раз." }, { status: 503 });
  }
}
