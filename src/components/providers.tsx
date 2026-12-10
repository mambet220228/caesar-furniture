"use client";

/* eslint-disable react-hooks/set-state-in-effect -- intentional UI/hydration synchronization */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import {
  priceForVariant,
  variantStock,
  type Category,
  type Product,
} from "@/lib/products";
import type { Catalog } from "@/lib/catalog";
import {
  computeTotals,
  type DeliveryMethod,
  type ServiceOptions,
  type Totals,
} from "@/lib/pricing";
import { clamp } from "@/lib/money";
import { trackAnalytics } from "@/lib/analytics-client";

/* ------------------------------------------------------------------ */
/*  Безопасная работа с хранилищем: переживает приватный режим,        */
/*  повреждённый JSON и отсутствие window на сервере.                  */
/* ------------------------------------------------------------------ */

function readStorage<T>(key: string, session = false): T | null {
  if (typeof window === "undefined") return null;
  try {
    const store = session ? window.sessionStorage : window.localStorage;
    const raw = store.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: unknown, session = false) {
  if (typeof window === "undefined") return;
  try {
    const store = session ? window.sessionStorage : window.localStorage;
    store.setItem(key, JSON.stringify(value));
  } catch {
    /* хранилище недоступно — приложение продолжает работать в памяти */
  }
}

function removeStorage(key: string, session = false) {
  if (typeof window === "undefined") return;
  try {
    (session ? window.sessionStorage : window.localStorage).removeItem(key);
  } catch {
    /* noop */
  }
}

/* ------------------------------------------------------------------ */
/*  Тосты                                                              */
/* ------------------------------------------------------------------ */

export interface ToastAction {
  href: string;
  label: string;
}

export interface Toast {
  id: number;
  kind: "ok" | "info" | "error";
  title: string;
  description?: string;
  action?: ToastAction;
}

interface ToastCtx {
  push: (t: Omit<Toast, "id">) => void;
}

const ToastContext = createContext<ToastCtx | null>(null);

export function useToast(): ToastCtx {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast вне ToastProvider");
  return ctx;
}

let toastSeq = 1;

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const router = useRouter();

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const push = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = toastSeq++;
      setToasts((list) => [...list.slice(-3), { ...t, id }]);
      const timer = setTimeout(() => dismiss(id), 4500);
      timers.current.set(id, timer);
    },
    [dismiss]
  );

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((t) => clearTimeout(t));
  }, []);

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-end sm:pr-6"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const Icon =
            t.kind === "ok" ? CheckCircle2 : t.kind === "error" ? AlertTriangle : Info;
          return (
            <div
              key={t.id}
              role={t.kind === "error" ? "alert" : "status"}
              className="toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-lift/95 p-4 shadow-2xl shadow-black/60 backdrop-blur-md"
            >
              <Icon
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  t.kind === "error" ? "text-red-300" : "text-gold"
                }`}
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-bone">{t.title}</p>
                {t.description ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-mute">{t.description}</p>
                ) : null}
                {t.action ? (
                  <button
                    type="button"
                    onClick={() => {
                      dismiss(t.id);
                      router.push(t.action!.href);
                    }}
                    className="mt-2 text-xs font-semibold uppercase tracking-wider text-gold underline-offset-4 hover:text-gold-2 hover:underline"
                  >
                    {t.action.label}
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Закрыть уведомление"
                className="-m-1 rounded-md p-1 text-mute transition hover:text-bone"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/*  Каталог из SQLite                                                  */
/* ------------------------------------------------------------------ */

interface CatalogCtx {
  categories: Category[];
  products: Product[];
  productById: (id: string) => Product | undefined;
  productBySlug: (slug: string) => Product | undefined;
  categoryById: (id: string) => Category | undefined;
}

const CatalogContext = createContext<CatalogCtx | null>(null);

function CatalogProvider({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  const value = useMemo<CatalogCtx>(() => {
    const byId = new Map(catalog.products.map((product) => [product.id, product]));
    const bySlug = new Map(catalog.products.map((product) => [product.slug, product]));
    const byCategory = new Map<string, Category>(catalog.categories.map((category) => [category.id, category]));
    return {
      categories: catalog.categories,
      products: catalog.products,
      productById: (id: string) => byId.get(id),
      productBySlug: (slug: string) => bySlug.get(slug),
      categoryById: (id: string) => byCategory.get(id),
    };
  }, [catalog]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogCtx {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog вне CatalogProvider");
  return ctx;
}

/* ------------------------------------------------------------------ */
/*  Корзина                                                            */
/* ------------------------------------------------------------------ */

export interface CartLine {
  productId: string;
  variantId: string;
  qty: number;
}

interface CartState {
  lines: CartLine[];
  promo: string | null;
}

interface CartCtx {
  ready: boolean;
  lines: CartLine[];
  promo: string | null;
  count: number;
  addLine: (product: Product, variantId: string, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  removeLine: (key: string) => void;
  applyPromo: (code: string) => void;
  removePromo: () => void;
  clear: () => void;
  lineKey: (l: Pick<CartLine, "productId" | "variantId">) => string;
  totals: (method?: DeliveryMethod, services?: ServiceOptions) => Totals;
}

const CART_KEY = "caesar_cart_v2";
const CartContext = createContext<CartCtx | null>(null);

function sanitizeCart(raw: unknown, products: Product[]): CartState {
  const empty: CartState = { lines: [], promo: null };
  if (!raw || typeof raw !== "object") return empty;
  const state = raw as Partial<CartState>;
  const byId = new Map(products.map((product) => [product.id, product]));
  const merged = new Map<string, CartLine>();
  for (const l of Array.isArray(state.lines) ? state.lines : []) {
    if (!l || typeof l !== "object") continue;
    const product = byId.get(String(l.productId ?? ""));
    if (!product) continue; // товар удалён из каталога
    const requestedVariant = String(l.variantId ?? "");
    const fallbackVariant = product.variants.find((v) => variantStock(product, v.id) > 0);
    const variantId =
      variantStock(product, requestedVariant) > 0
        ? requestedVariant
        : fallbackVariant?.id;
    if (!variantId) continue;
    const stock = variantStock(product, variantId);
    const qty = clamp(Math.floor(Number(l.qty) || 1), 1, stock);
    const key = `${product.id}|${variantId}`;
    const prev = merged.get(key);
    merged.set(key, {
      productId: product.id,
      variantId,
      qty: prev ? clamp(prev.qty + qty, 1, stock) : qty,
    });
  }
  return {
    lines: [...merged.values()],
    promo: typeof state.promo === "string" && state.promo ? state.promo : null,
  };
}

export function cartLineKey(l: Pick<CartLine, "productId" | "variantId">) {
  return `${l.productId}|${l.variantId}`;
}

function CartProvider({ children }: { children: ReactNode }) {
  const { products, productById } = useCatalog();
  const [state, setState] = useState<CartState>({ lines: [], promo: null });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setState(sanitizeCart(readStorage(CART_KEY), products));
    setReady(true);
  }, [products]);

  useEffect(() => {
    if (ready) writeStorage(CART_KEY, state);
  }, [state, ready]);

  const addLine = useCallback(
    (product: Product, variantId: string, qty = 1) => {
      const stock = variantStock(product, variantId);
      if (stock <= 0) return;
      const wanted = clamp(Math.floor(qty) || 1, 1, stock);
      trackAnalytics("cart_add", {
        productId: product.id,
        details: { variantId, quantity: wanted },
      });
      setState((s) => {
        const key = cartLineKey({ productId: product.id, variantId });
        const idx = s.lines.findIndex((l) => cartLineKey(l) === key);
        const lines = [...s.lines];
        if (idx >= 0) {
          lines[idx] = { ...lines[idx], qty: clamp(lines[idx].qty + wanted, 1, stock) };
        } else {
          lines.push({ productId: product.id, variantId, qty: wanted });
        }
        return { ...s, lines };
      });
    },
    []
  );

  const setQty = useCallback((key: string, qty: number) => {
    const [productId, variantId] = key.split("|");
    trackAnalytics("cart_quantity", { productId, details: { variantId, quantity: qty } });
    setState((s) => ({
      ...s,
      lines: s.lines
        .map((l) => {
          if (cartLineKey(l) !== key) return l;
          const product = productById(l.productId);
          const stock = product ? variantStock(product, l.variantId) : 0;
          return { ...l, qty: clamp(Math.floor(qty) || 1, 1, Math.max(1, stock)) };
        })
        .filter((l) => l.qty > 0),
    }));
  }, [productById]);

  const removeLine = useCallback((key: string) => {
    const [productId, variantId] = key.split("|");
    trackAnalytics("cart_remove", { productId, details: { variantId } });
    setState((s) => ({ ...s, lines: s.lines.filter((l) => cartLineKey(l) !== key) }));
  }, []);

  const applyPromo = useCallback((code: string) => {
    setState((s) => ({ ...s, promo: code.trim().toUpperCase() }));
  }, []);

  const removePromo = useCallback(() => {
    setState((s) => ({ ...s, promo: null }));
  }, []);

  const clear = useCallback(() => setState({ lines: [], promo: null }), []);

  const totals = useCallback(
    (method: DeliveryMethod = "courier", services?: ServiceOptions): Totals =>
      computeTotals(
        state.lines
          .map((l) => {
            const p = productById(l.productId);
            return p ? { priceKopecks: priceForVariant(p, l.variantId), qty: l.qty } : null;
          })
          .filter((l): l is NonNullable<typeof l> => l !== null),
        state.promo,
        method,
        services
      ),
    [state, productById]
  );

  const value = useMemo<CartCtx>(
    () => ({
      ready,
      lines: state.lines,
      promo: state.promo,
      count: state.lines.reduce((n, l) => n + l.qty, 0),
      addLine,
      setQty,
      removeLine,
      applyPromo,
      removePromo,
      clear,
      lineKey: cartLineKey,
      totals,
    }),
    [ready, state, addLine, setQty, removeLine, applyPromo, removePromo, clear, totals]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartCtx {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart вне CartProvider");
  return ctx;
}

/* ------------------------------------------------------------------ */
/*  Избранное                                                          */
/* ------------------------------------------------------------------ */

interface FavCtx {
  ready: boolean;
  ids: string[];
  has: (id: string) => boolean;
  toggle: (id: string) => boolean;
}

const FAV_KEY = "caesar_fav_v1";
const FavContext = createContext<FavCtx | null>(null);

function FavProvider({ children }: { children: ReactNode }) {
  const { productById } = useCatalog();
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raw = readStorage<string[]>(FAV_KEY);
    setIds(
      Array.isArray(raw)
        ? raw.filter((id): id is string => typeof id === "string" && Boolean(productById(id)))
        : []
    );
    setReady(true);
  }, [productById]);

  useEffect(() => {
    if (ready) writeStorage(FAV_KEY, ids);
  }, [ids, ready]);

  const toggle = useCallback((id: string): boolean => {
    const added = !ids.includes(id);
    const product = productById(id);
    if (product) trackAnalytics(added ? "favorite_add" : "favorite_remove", { productId: id });
    setIds((list) =>
      list.includes(id) ? list.filter((item) => item !== id) : [...list, id]
    );
    return added;
  }, [ids, productById]);

  const value = useMemo<FavCtx>(
    () => ({
      ready,
      ids,
      has: (id) => ids.includes(id),
      toggle,
    }),
    [ids, ready, toggle]
  );

  return <FavContext.Provider value={value}>{children}</FavContext.Provider>;
}

export function useFavorites(): FavCtx {
  const ctx = useContext(FavContext);
  if (!ctx) throw new Error("useFavorites вне FavProvider");
  return ctx;
}

/* ------------------------------------------------------------------ */
/*  Недавно просмотренные                                              */
/* ------------------------------------------------------------------ */

interface RecentCtx {
  ready: boolean;
  slugs: string[];
  add: (slug: string) => void;
}

const RECENT_KEY = "caesar_recent_v1";
const RecentContext = createContext<RecentCtx | null>(null);

function RecentProvider({ children }: { children: ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raw = readStorage<string[]>(RECENT_KEY);
    setSlugs(
      Array.isArray(raw)
        ? raw.filter((s): s is string => typeof s === "string").slice(0, 8)
        : []
    );
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) writeStorage(RECENT_KEY, slugs);
  }, [slugs, ready]);

  const add = useCallback((slug: string) => {
    setSlugs((list) => [slug, ...list.filter((s) => s !== slug)].slice(0, 8));
  }, []);

  const value = useMemo<RecentCtx>(() => ({ ready, slugs, add }), [ready, slugs, add]);
  return <RecentContext.Provider value={value}>{children}</RecentContext.Provider>;
}

export function useRecent(): RecentCtx {
  const ctx = useContext(RecentContext);
  if (!ctx) throw new Error("useRecent вне RecentProvider");
  return ctx;
}

/* ------------------------------------------------------------------ */

export { readStorage, writeStorage, removeStorage };

export function AppProviders({
  catalog,
  children,
}: {
  catalog: Catalog;
  children: ReactNode;
}) {
  return (
    <ToastProvider>
      <CatalogProvider catalog={catalog}>
        <CartProvider>
          <FavProvider>
            <RecentProvider>{children}</RecentProvider>
          </FavProvider>
        </CartProvider>
      </CatalogProvider>
    </ToastProvider>
  );
}
