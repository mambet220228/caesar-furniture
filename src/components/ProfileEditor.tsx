"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, X } from "lucide-react";
import type { EditableProfile, ProfileField } from "@/lib/profile-update";

const FIELD_LABELS: Record<ProfileField, string> = {
  fullName: "ФИО",
  phone: "Телефон",
  email: "Электронная почта",
  city: "Город доставки",
  address: "Адрес доставки",
};

export function ProfileEditor({
  initial,
  endpoint,
  mode = "self",
}: {
  initial: EditableProfile;
  endpoint: string;
  mode?: "self" | "admin";
}) {
  const router = useRouter();
  const [values, setValues] = useState<EditableProfile>(initial);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const update = (field: ProfileField, value: string) => setValues((current) => ({ ...current, [field]: value }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    const changed = (Object.keys(FIELD_LABELS) as ProfileField[]).filter((field) => values[field].trim() !== initial[field].trim());
    if (changed.length === 0) {
      setMessage({ text: "Изменений нет.", error: false });
      return;
    }
    const summary = changed.map((field) => `${FIELD_LABELS[field]}: «${initial[field] || "не указано"}» → «${values[field] || "не указано"}»`).join("\n");
    const prompt = mode === "admin"
      ? `Сохранить изменения данных покупателя?\n\n${summary}\n\nИзменение попадёт в журнал профиля.`
      : `Сохранить изменения профиля?\n\n${summary}\n\nИзменение будет видно в истории профиля.`;
    if (!window.confirm(prompt)) return;

    setBusy(true);
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => null) as { ok?: boolean; changed?: boolean; message?: string } | null;
      if (!response.ok || !data?.ok) {
        setMessage({ text: data?.message ?? "Не удалось сохранить данные.", error: true });
        return;
      }
      setOpen(false);
      setMessage({ text: data.changed ? "Изменения сохранены и добавлены в журнал профиля." : "Данные не изменились.", error: false });
      router.refresh();
    } catch {
      setMessage({ text: "Нет соединения с сервером. Данные не изменены.", error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 border-t border-line/70 pt-4">
      <button
        type="button"
        onClick={() => { setMessage(null); setOpen((current) => !current); }}
        aria-expanded={open}
        className="btn btn-ghost !min-h-10 !w-full !text-[0.62rem]"
      >
        {open ? <X className="h-4 w-4" aria-hidden /> : <Pencil className="h-4 w-4 text-gold" aria-hidden />}
        {open ? "Закрыть форму" : mode === "admin" ? "Изменить данные покупателя" : "Изменить мои данные"}
      </button>

      {open ? (
        <form onSubmit={submit} className="mt-4 space-y-3 rounded-2xl border border-gold/25 bg-void/40 p-4">
          <label className="block"><span className="label">ФИО</span><input className="input" autoComplete="name" maxLength={120} required value={values.fullName} onChange={(event) => update("fullName", event.target.value)} /></label>
          <label className="block"><span className="label">Телефон</span><input className="input" type="tel" autoComplete="tel" maxLength={24} required value={values.phone} onChange={(event) => update("phone", event.target.value)} /></label>
          <label className="block"><span className="label">Электронная почта</span><input className="input" type="email" autoComplete="email" maxLength={120} required value={values.email} onChange={(event) => update("email", event.target.value)} /></label>
          <label className="block"><span className="label">Город доставки</span><input className="input" autoComplete="address-level2" maxLength={80} value={values.city} onChange={(event) => update("city", event.target.value)} placeholder="Например, Москва" /></label>
          <label className="block"><span className="label">Адрес доставки</span><textarea className="input min-h-20 resize-y" autoComplete="street-address" maxLength={160} value={values.address} onChange={(event) => update("address", event.target.value)} placeholder="Улица, дом, квартира" /></label>
          <p className="text-xs leading-relaxed text-mute">Перед сохранением покажу сводку изменений. Старые и новые значения останутся в журнале профиля; данные прошлых заказов не переписываются.</p>
          {message ? <p role={message.error ? "alert" : "status"} className={`rounded-xl border p-3 text-xs ${message.error ? "border-red-400/30 bg-red-400/10 text-red-200" : "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"}`}>{message.text}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="btn btn-gold !min-h-10 !text-[0.62rem]"><Check className="h-4 w-4" aria-hidden />{busy ? "Сохраняем…" : "Проверить и сохранить"}</button>
            <button type="button" disabled={busy} onClick={() => { setValues(initial); setOpen(false); setMessage(null); }} className="btn btn-ghost !min-h-10 !text-[0.62rem]">Отмена</button>
          </div>
        </form>
      ) : message ? <p role={message.error ? "alert" : "status"} className={`mt-3 rounded-xl border p-3 text-xs ${message.error ? "border-red-400/30 bg-red-400/10 text-red-200" : "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"}`}>{message.text}</p> : null}
    </div>
  );
}
