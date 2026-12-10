import { History } from "lucide-react";
import type { userProfileChanges } from "@/db/schema";
import type { ProfileChangeSet, ProfileField } from "@/lib/profile-update";

type ChangeRow = typeof userProfileChanges.$inferSelect;
const LABELS: Record<ProfileField, string> = {
  fullName: "ФИО",
  phone: "Телефон",
  email: "Электронная почта",
  city: "Город доставки",
  address: "Адрес доставки",
};

function parseChanges(raw: string): ProfileChangeSet {
  try { return JSON.parse(raw) as ProfileChangeSet; } catch { return {}; }
}

export function ProfileChangeLog({ changes }: { changes: ChangeRow[] }) {
  return (
    <section className="mt-6" aria-labelledby="profile-change-log-title">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-gold" aria-hidden />
        <h2 id="profile-change-log-title" className="font-display text-lg font-bold text-bone">История изменений профиля</h2>
      </div>
      {changes.length ? (
        <ol className="mt-3 space-y-2">
          {changes.map((row) => {
            const values = parseChanges(row.changes);
            const fields = (Object.keys(LABELS) as ProfileField[]).filter((field) => values[field]);
            const actor = row.source === "admin" ? `Изменил администратор · ${row.changedByName}` : "Изменил пользователь";
            return (
              <li key={row.id} className="rounded-xl border border-line/70 bg-lift/35 p-3">
                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                  <p className="text-xs font-semibold text-bone">{actor}</p>
                  <time className="text-[0.68rem] text-mute">{new Date(row.createdAt).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Moscow" })} МСК</time>
                </div>
                <ul className="mt-2 space-y-1">
                  {fields.map((field) => {
                    const change = values[field]!;
                    return <li key={field} className="break-words text-xs text-mute"><span className="text-gold-2">{LABELS[field]}:</span> {change.from || "не указано"} <span aria-hidden>→</span> {change.to || "не указано"}</li>;
                  })}
                </ul>
              </li>
            );
          })}
        </ol>
      ) : <p className="mt-3 text-xs text-mute">Изменений ещё не было.</p>}
    </section>
  );
}
