"use client";

import {
  useEffect,
  useRef,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";

type DialogVariant = "center" | "sheet" | "side" | "top" | "free";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  variant?: DialogVariant;
  panelClassName?: string;
  /** id элемента с заголовком для aria-labelledby */
  labelledBy?: string;
  /** не закрывать кликом по подложке (например, пока идёт отправка) */
  staticBackdrop?: boolean;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input:not([disabled]), select, [tabindex]:not([tabindex="-1"])';

export function Dialog({
  open,
  onClose,
  label,
  children,
  variant = "center",
  panelClassName = "",
  labelledBy,
  staticBackdrop = false,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevActive = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    const prevPadRight = html.style.paddingRight;
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    if (scrollbarWidth > 0) html.style.paddingRight = `${scrollbarWidth}px`;

    const focusables = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    (focusables?.[0] ?? panelRef.current)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);

    return () => {
      document.removeEventListener("keydown", onKey, true);
      html.style.overflow = prevOverflow;
      html.style.paddingRight = prevPadRight;
      prevActive?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const align =
    variant === "sheet"
      ? "items-end"
      : variant === "side"
        ? "items-stretch justify-end"
        : variant === "top"
          ? "items-start"
          : "items-center justify-center p-4 sm:p-6";

  const basePanel =
    variant === "sheet"
      ? "dialog-sheet w-full max-h-[88dvh] overflow-y-auto rounded-t-3xl border-t border-line bg-stone pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      : variant === "side"
        ? "dialog-side h-[100dvh] w-[88%] max-w-sm overflow-y-auto border-l border-line bg-stone"
        : variant === "top"
          ? "dialog-top w-full border-b border-line bg-void/95 backdrop-blur-xl"
          : variant === "free"
            ? "dialog-center"
            : "dialog-center w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-stone shadow-2xl shadow-black/70 max-h-[92dvh]";

  const stop = (e: ReactKeyboardEvent) => e.stopPropagation();

  return createPortal(
    <div className="fixed inset-0 z-[90]" onKeyDown={stop}>
      <div
        className="dialog-backdrop absolute inset-0 bg-black/75 backdrop-blur-[2px]"
        aria-hidden
        onClick={staticBackdrop ? undefined : onClose}
      />
      <div className={`pointer-events-none absolute inset-0 flex ${align}`}>
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={labelledBy ? undefined : label}
          aria-labelledby={labelledBy}
          tabIndex={-1}
          className={`pointer-events-auto outline-none ${basePanel} ${panelClassName}`}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
