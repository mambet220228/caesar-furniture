"use client";

import { useActionState } from "react";
import { KeyRound, Save } from "lucide-react";
import { changePassword, type PasswordFormState } from "@/app/admin/settings/actions";

const initialState: PasswordFormState = {};

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, initialState);

  return (
    <form action={formAction} className="card mt-6 max-w-2xl p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/30 bg-gold/10 text-gold">
          <KeyRound className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-display text-xl font-bold text-bone">Смена пароля администратора</h2>
          <p className="mt-1 text-xs text-mute">Обязательно сделайте это перед отправкой публичной ссылки.</p>
        </div>
      </div>

      {state.error ? (
        <p className="mt-5 rounded-xl border border-red-400/40 bg-red-400/10 p-4 text-sm text-red-200" role="alert">{state.error}</p>
      ) : null}
      {state.success ? (
        <p className="mt-5 rounded-xl border border-emerald-400/40 bg-emerald-400/10 p-4 text-sm text-emerald-200" role="status">{state.success}</p>
      ) : null}

      <div className="mt-6 space-y-4">
        <label className="block">
          <span className="label">Текущий пароль</span>
          <input name="currentPassword" type="password" required autoComplete="current-password" className="input" />
        </label>
        <label className="block">
          <span className="label">Новый пароль</span>
          <input name="newPassword" type="password" required minLength={8} autoComplete="new-password" className="input" />
        </label>
        <label className="block">
          <span className="label">Повторите новый пароль</span>
          <input name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" className="input" />
        </label>
      </div>

      <button type="submit" disabled={pending} className="btn btn-gold mt-6">
        <Save className="h-4 w-4" aria-hidden />
        {pending ? "Сохраняем…" : "Сменить пароль"}
      </button>
    </form>
  );
}
