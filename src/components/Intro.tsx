"use client";

/* eslint-disable react-hooks/set-state-in-effect -- intentional UI/hydration synchronization */

import { useEffect, useRef, useState } from "react";
import { readStorage, writeStorage } from "@/components/providers";
import { Monogram } from "@/components/Monogram";

const SEEN_KEY = "caesar_intro_seen";
const BRAND = "CAESAR";
const DESCRIPTOR = "FURNITURE";

/**
 * Короткое появление Цезаря при первом визите за сессию.
 * Не блокирует магазин: пропуск по кнопке, Escape, авто-завершение.
 * При prefers-reduced-motion — спокойная статичная композиция.
 */
export function Intro() {
  const [mode, setMode] = useState<"hidden" | "deciding" | "anim" | "static">("hidden");
  const [leaving, setLeaving] = useState(false);
  const skipRef = useRef<HTMLButtonElement | null>(null);
  const closed = useRef(false);

  useEffect(() => {
    if (readStorage(SEEN_KEY, true)) {
      setMode("hidden");
      return;
    }
    writeStorage(SEEN_KEY, true, true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setMode(reduced ? "static" : "anim");
  }, []);

  useEffect(() => {
    if (mode !== "anim" && mode !== "static") return;
    closed.current = false;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const t = setTimeout(() => skipRef.current?.focus(), 80);

    const duration = mode === "anim" ? 3300 : 1700;
    const timer = setTimeout(() => close(), duration);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);

    function close() {
      if (closed.current) return;
      closed.current = true;
      setLeaving(true);
      setTimeout(() => setMode("hidden"), 500);
    }

    return () => {
      clearTimeout(timer);
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      html.style.overflow = prev;
    };
  }, [mode]);

  if (mode === "hidden" || mode === "deciding") return null;

  const animated = mode === "anim";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Приветствие CAESAR FURNITURE"
      className={`fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-void transition-opacity duration-500 ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Золотое свечение */}
      <div
        aria-hidden
        className={`absolute left-1/2 top-1/2 h-[75vmin] w-[75vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(200,164,93,0.16),transparent_65%)] ${animated ? "intro-glow" : ""}`}
      />

      <div className="relative flex flex-col items-center px-6 text-center">
        <div className="relative">
          <img
            src="/images/products/sofa-imperator-cutout.svg"
            alt="Скульптурный диван CAESAR FURNITURE"
            width={800}
            height={600}
            fetchPriority="high"
            decoding="async"
            draggable={false}
            className={`img-mask-fade h-[32vh] w-auto object-contain sm:h-[38vh] ${
              animated ? "intro-caesar" : ""
            }`}
          />
        </div>

        <div className="-mt-6 sm:-mt-10">
          <Monogram size={animated ? 34 : 30} className="mx-auto mb-4 opacity-90" />
          <p
            aria-label="CAESAR FURNITURE"
            className="font-display text-[clamp(2.2rem,8vw,4.4rem)] font-bold leading-none tracking-[0.14em] text-bone"
          >
            {BRAND.split("").map((ch, i) => (
              <span
                key={i}
                aria-hidden
                className={animated ? "intro-letter" : undefined}
                style={animated ? { animationDelay: `${0.75 + i * 0.07}s` } : undefined}
              >
                {ch}
              </span>
            ))}
            {" "}
            <span
              aria-hidden
              className={`text-gold-2 ${animated ? "intro-letter" : ""}`}
              style={animated ? { animationDelay: "1.25s" } : undefined}
            >
              {DESCRIPTOR}
            </span>
          </p>
          <div
            aria-hidden
            className={`gold-hr mx-auto mt-5 w-40 sm:w-56 ${animated ? "intro-line" : ""}`}
          />
          <p
            className={`mt-4 text-[0.7rem] font-semibold uppercase tracking-[0.34em] text-mute ${
              animated ? "anim-rise d5" : ""
            }`}
          >
            Дизайнерская мебель
          </p>
        </div>
      </div>

      <button
        ref={skipRef}
        type="button"
        onClick={() => {
          if (closed.current) return;
          closed.current = true;
          setLeaving(true);
          setTimeout(() => setMode("hidden"), 300);
        }}
        className="btn btn-quiet absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-5 border border-line/70 !text-mute hover:!text-gold-2"
      >
        Пропустить
      </button>
    </div>
  );
}
