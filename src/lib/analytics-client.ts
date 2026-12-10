"use client";

export type AnalyticsEventName =
  | "page_view"
  | "page_time"
  | "product_view"
  | "favorite_add"
  | "favorite_remove"
  | "cart_add"
  | "cart_remove"
  | "cart_quantity"
  | "search"
  | "catalog_filter"
  | "checkout_start"
  | "login"
  | "registration";

export interface AnalyticsIdentity {
  visitorId: string;
  sessionId: string;
}

const VISITOR_KEY = "caesar_analytics_visitor_v1";
const SESSION_KEY = "caesar_analytics_session_v1";

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function getOrCreate(key: string, storage: Storage) {
  try {
    const existing = storage.getItem(key);
    if (existing && /^[a-zA-Z0-9-]{16,64}$/.test(existing)) return existing;
    const next = createId();
    storage.setItem(key, next);
    return next;
  } catch {
    return createId();
  }
}

export function getAnalyticsIdentity(): AnalyticsIdentity {
  if (typeof window === "undefined") return { visitorId: "", sessionId: "" };
  return {
    visitorId: getOrCreate(VISITOR_KEY, window.localStorage),
    sessionId: getOrCreate(SESSION_KEY, window.sessionStorage),
  };
}

export function trackAnalytics(
  event: AnalyticsEventName,
  data: {
    path?: string;
    productId?: string;
    searchTerm?: string;
    durationMs?: number;
    details?: Record<string, string | number | boolean | null>;
  } = {}
) {
  if (typeof window === "undefined") return;
  const path = (data.path ?? window.location.pathname).split(/[?#]/, 1)[0].slice(0, 240);
  if (path.startsWith("/admin") || path.startsWith("/api/")) return;
  const { visitorId, sessionId } = getAnalyticsIdentity();
  const payload = {
    id: createId(),
    visitorId,
    sessionId,
    event,
    path,
    productId: data.productId,
    searchTerm: data.searchTerm?.trim().slice(0, 120),
    durationMs: data.durationMs,
    details: data.details,
  };
  try {
    void fetch("/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
      credentials: "same-origin",
    }).catch(() => undefined);
  } catch {
    // Analytics is best-effort and must never interrupt shopping.
  }
}
