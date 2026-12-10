import { randomUUID } from "node:crypto";
import { and, eq, ne } from "drizzle-orm";
import { db, ensureDatabase } from "@/db";
import { userProfileChanges, users } from "@/db/schema";
import type { PublicUser } from "@/lib/auth";

export interface EditableProfile {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
}

export type ProfileField = keyof EditableProfile;
export type ProfileChangeSet = Partial<Record<ProfileField, { from: string; to: string }>>;

export type ProfileUpdateResult =
  | { ok: true; changed: boolean }
  | { ok: false; status: 400 | 404 | 409; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FIELDS: ProfileField[] = ["fullName", "phone", "email", "city", "address"];

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function updateProfileRecord({
  targetId,
  actor,
  source,
  input,
}: {
  targetId: string;
  actor: Pick<PublicUser, "id" | "fullName" | "role">;
  source: "self" | "admin";
  input: unknown;
}): Promise<ProfileUpdateResult> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, status: 400, message: "Некорректные данные профиля." };
  }
  const raw = input as Record<string, unknown>;
  const profile: EditableProfile = {
    fullName: clean(raw.fullName, 120),
    phone: clean(raw.phone, 24),
    email: clean(raw.email, 120).toLowerCase(),
    city: clean(raw.city, 80),
    address: clean(raw.address, 160),
  };
  const phoneDigits = profile.phone.replace(/\D/g, "");
  if (profile.fullName.length < 3) return { ok: false, status: 400, message: "Укажите ФИО не короче 3 символов." };
  if (phoneDigits.length < 10 || phoneDigits.length > 15) return { ok: false, status: 400, message: "Проверьте номер телефона." };
  if (!EMAIL_RE.test(profile.email)) return { ok: false, status: 400, message: "Проверьте адрес электронной почты." };

  await ensureDatabase();
  const [target] = await db
    .select({ id: users.id, fullName: users.fullName, phone: users.phone, email: users.email, city: users.city, address: users.address, role: users.role })
    .from(users)
    .where(eq(users.id, targetId))
    .limit(1);
  if (!target) return { ok: false, status: 404, message: "Пользователь не найден." };
  if (source === "admin" && target.role !== "customer") {
    return { ok: false, status: 404, message: "Можно редактировать только аккаунт покупателя." };
  }

  const [duplicate] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, profile.email), ne(users.id, targetId)))
    .limit(1);
  if (duplicate) return { ok: false, status: 409, message: "Эта почта уже используется другим аккаунтом." };

  const changes: ProfileChangeSet = {};
  for (const field of FIELDS) {
    const before = target[field] ?? "";
    const after = profile[field];
    if (before !== after) changes[field] = { from: before, to: after };
  }
  if (Object.keys(changes).length === 0) return { ok: true, changed: false };

  try {
    await db.transaction(async (tx) => {
      await tx.update(users).set(profile).where(eq(users.id, targetId));
      await tx.insert(userProfileChanges).values({
        id: randomUUID(),
        userId: targetId,
        changedByUserId: actor.id,
        changedByName: actor.fullName,
        changedByRole: actor.role,
        source,
        changes: JSON.stringify(changes),
      });
    });
  } catch (error) {
    if (error instanceof Error && /unique|constraint/i.test(error.message)) {
      return { ok: false, status: 409, message: "Эта почта уже используется другим аккаунтом." };
    }
    throw error;
  }

  return { ok: true, changed: true };
}
