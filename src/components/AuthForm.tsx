"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { getAnalyticsIdentity, trackAnalytics } from "@/lib/analytics-client";

type FieldErrors = Record<string, string>;

export function AuthForm({
  mode,
  next,
}: {
  mode: "login" | "register";
  next?: string;
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const isRegister = mode === "register";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    const form = new FormData(event.currentTarget);
    const payload = {
      analyticsVisitorId: getAnalyticsIdentity().visitorId,
      fullName: String(form.get("fullName") ?? ""),
      phone: String(form.get("phone") ?? ""),
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      agree: form.get("agree") === "on",
    };
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        user?: { role?: string };
        errors?: { field: string; message: string }[];
      };
      if (!response.ok || !data.ok) {
        const next: FieldErrors = {};
        for (const error of data.errors ?? []) next[error.field] = error.message;
        if (!Object.keys(next).length) next.form = "Не удалось выполнить запрос. Попробуйте ещё раз.";
        setErrors(next);
        return;
      }
      trackAnalytics(isRegister ? "registration" : "login", {
        path: isRegister ? "/register" : "/login",
      });
      const destination = next ?? (data.user?.role === "admin" ? "/admin" : "/account");
      router.push(destination);
      router.refresh();
    } catch {
      setErrors({ form: "Нет связи с сервером. Проверьте, что START.bat продолжает работать." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {isRegister ? (
        <label className="block">
          <span className="label">ФИО</span>
          <input
            name="fullName"
            autoComplete="name"
            className="input"
            placeholder="Гулиев Ясин Агаалиевич"
            required
          />
          {errors.fullName ? <span className="field-error">{errors.fullName}</span> : null}
        </label>
      ) : null}

      {isRegister ? (
        <label className="block">
          <span className="label">Телефон</span>
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            className="input"
            placeholder="+7 (___) ___-__-__"
            required
          />
          {errors.phone ? <span className="field-error">{errors.phone}</span> : null}
        </label>
      ) : null}

      <label className="block">
        <span className="label">Почта</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          className="input"
          placeholder="you@example.com"
          required
        />
        {errors.email ? <span className="field-error">{errors.email}</span> : null}
      </label>

      <label className="block">
        <span className="label">Пароль</span>
        <span className="relative block">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={isRegister ? "new-password" : "current-password"}
            className="input pr-12"
            placeholder={isRegister ? "Минимум 6 символов" : "Ваш пароль"}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
            className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-mute transition hover:bg-lift hover:text-gold-2"
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        </span>
        {errors.password ? <span className="field-error">{errors.password}</span> : null}
      </label>

      {isRegister ? (
        <label className="flex items-start gap-3 text-xs leading-relaxed text-mute">
          <input
            name="agree"
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-line bg-stone accent-[#C8A45D]"
            required
          />
          <span>
            Согласен с условиями обработки персональных данных и политикой конфиденциальности.
            {errors.agree ? <span className="field-error">{errors.agree}</span> : null}
          </span>
        </label>
      ) : null}

      {errors.form ? (
        <p className="rounded-xl border border-red-400/40 bg-red-400/10 p-3 text-xs text-red-200" role="alert">
          {errors.form}
        </p>
      ) : null}

      <button type="submit" disabled={busy} className="btn btn-gold w-full !py-3.5">
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Подождите…
          </>
        ) : (
          <>
            {isRegister ? "Создать аккаунт" : "Войти"}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </>
        )}
      </button>

      <p className="text-center text-xs text-mute">
        {isRegister ? "Уже есть аккаунт?" : "Впервые на сайте?"}{" "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-semibold text-gold-2 transition hover:text-gold"
        >
          {isRegister ? "Войти" : "Зарегистрироваться"}
        </Link>
      </p>
    </form>
  );
}
