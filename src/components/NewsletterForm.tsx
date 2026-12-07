"use client";

import { useState, useId } from "react";
import { Send } from "lucide-react";
import { useToast } from "@/components/providers";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const toast = useToast();
  const id = useId();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError("Проверьте адрес почты — похоже, в нём опечатка");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      if (!res.ok) throw new Error("bad response");
      setDone(true);
      setEmail("");
    } catch {
      toast.push({
        kind: "error",
        title: "Не удалось подписаться",
        description: "Повторите попытку чуть позже.",
      });
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 text-sm text-gold-2" role="status">
        Вы в списке. Демонстрационный режим: письма отправляться не будут.
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={compact ? "" : "w-full"}>
      <label htmlFor={`nl-${id}`} className="sr-only">
        Электронная почта для новостей бренда
      </label>
      <div className="flex gap-2">
        <input
          id={`nl-${id}`}
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ваша@почта.ru"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `nl-err-${id}` : undefined}
          className={`input flex-1 ${error ? "input-error" : ""}`}
        />
        <button
          type="submit"
          disabled={busy}
          className="btn btn-gold shrink-0 !px-4"
          aria-label="Подписаться на новости"
        >
          {busy ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-void/30 border-t-void" aria-hidden />
          ) : (
            <Send className="h-4 w-4" aria-hidden />
          )}
          <span className="hidden sm:inline">Подписаться</span>
        </button>
      </div>
      {error ? (
        <p id={`nl-err-${id}`} className="field-error" role="alert">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-[0.72rem] leading-relaxed text-mute">
          Добровольная подписка. В демо-режиме письма не отправляются.
        </p>
      )}
    </form>
  );
}
