"use client";

/* eslint-disable react-hooks/set-state-in-effect -- intentional UI/hydration synchronization */

import { useEffect, useRef, useState } from "react";
import { readStorage, writeStorage } from "@/components/providers";
import { Monogram } from "@/components/Monogram";

const SEEN_KEY = "caesar_intro_seen";
const BRAND = "CAESAR";
const DESCRIPTOR = "FURNITURE";

/** Короткая кинематографичная заставка при первом визите за сессию. */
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
    const focusTimer = setTimeout(() => skipRef.current?.focus(), 80);

    const duration = mode === "anim" ? 3600 : 1900;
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
      clearTimeout(focusTimer);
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
      className={`fixed inset-0 z-[120] overflow-hidden bg-void transition-opacity duration-500 ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Портрет Цезаря */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/caesar-intro.jpg"
        alt=""
        width={928}
        height={1152}
        fetchPriority="high"
        decoding="async"
        draggable={false}
        className={`absolute inset-0 h-full w-full object-contain object-center opacity-95 ${
          animated ? "intro-caesar" : ""
        }`}
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(11,11,13,0.28)_58%,rgba(11,11,13,0.92)_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-void via-void/80 to-transparent"
      />
      <div
        aria-hidden
        className="absolute inset-0 border-[12px] border-void/35 sm:border-[20px]"
      />

      <div className="absolute left-5 top-5 z-10 flex items-center gap-2 text-[0.58rem] font-semibold uppercase tracking-[0.32em] text-bone/55 sm:left-8 sm:top-8">
        <span className="h-px w-8 bg-gold/60" aria-hidden />
        Imperium · Design · 2026
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-[max(2rem,env(safe-area-inset-bottom))] text-center sm:pb-12">
        <Monogram size={animated ? 36 : 32} className="mx-auto mb-4 opacity-90" />
        <p
          aria-label="CAESAR FURNITURE"
          className="font-display text-[clamp(2rem,7.5vw,4.8rem)] font-bold leading-none tracking-[0.12em] text-bone"
        >
          {BRAND.split("").map((ch, i) => (
            <span
              key={i}
              aria-hidden
              className={animated ? "intro-letter" : undefined}
              style={animated ? { animationDelay: `${0.65 + i * 0.07}s` } : undefined}
            >
              {ch}
            </span>
          ))}{" "}
          <span
            aria-hidden
            className={`text-gold-2 ${animated ? "intro-letter" : ""}`}
            style={animated ? { animationDelay: "1.15s" } : undefined}
          >
            {DESCRIPTOR}
          </span>
        </p>
        <div
          aria-hidden
          className={`gold-hr mx-auto mt-5 w-44 sm:w-64 ${animated ? "intro-line" : ""}`}
        />
        <p
          className={`mt-4 text-[0.64rem] font-semibold uppercase tracking-[0.38em] text-mute ${
            animated ? "anim-rise d5" : ""
          }`}
        >
          Искусство жить красиво
        </p>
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
        className="btn btn-quiet absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-20 border border-line/70 !text-mute hover:!text-gold-2 sm:right-7"
      >
        Пропустить
      </button>
    </div>
  );
}
