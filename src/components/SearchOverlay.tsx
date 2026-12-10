"use client";

/* eslint-disable react-hooks/set-state-in-effect -- intentional UI/hydration synchronization */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { searchProducts, inStock, minProductPrice } from "@/lib/products";
import { useCatalog } from "@/components/providers";
import { formatKopecks, plural } from "@/lib/money";

const POPULAR = ["диван", "кресло", "дуб", "торшер", "керамика", "чёрный"];

export function SearchOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const router = useRouter();
  const { products, categoryById } = useCatalog();
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      // фокус после монтирования панели
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [open]);

  const results = useMemo(() => searchProducts(query, products), [query, products]);
  const shown = results.slice(0, 6);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) go(`/catalog?q=${encodeURIComponent(q)}`);
  };

  return (
    <Dialog open={open} onClose={onClose} label="Поиск по каталогу" variant="top">
      <div className="container-app pb-6 pt-24">
        <form onSubmit={submit} role="search" className="relative">
          <Search
            className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-mute"
            aria-hidden
          />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Поиск товаров"
            placeholder="Диван, дуб, торшер…"
            className="input h-14 rounded-2xl pl-13 pr-12 text-lg"
            style={{ paddingLeft: "3.25rem" }}
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Очистить поиск"
              className="absolute right-4 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-mute transition hover:bg-lift hover:text-bone"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          ) : null}
        </form>

        {!query.trim() ? (
          <div className="mt-5">
            <p className="label">Часто ищут</p>
            <div className="flex flex-wrap gap-2">
              {POPULAR.map((w) => (
                <button key={w} type="button" className="chip" onClick={() => setQuery(w)}>
                  {w}
                </button>
              ))}
            </div>
          </div>
        ) : shown.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-line p-8 text-center">
            <p className="font-display text-xl text-bone">Ничего не найдено</p>
            <p className="mt-2 text-sm text-mute">
              По запросу «{query.trim()}» товаров нет. Попробуйте другое слово — например, «диван» или «дуб».
            </p>
          </div>
        ) : (
          <div className="mt-5">
            <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line bg-stone/90">
              {shown.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/product/${p.slug}`}
                    onClick={onClose}
                    className="flex items-center gap-4 p-3 transition hover:bg-lift"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.images[0]}
                      alt={p.imageAlts[0] ?? p.name}
                      className={`h-14 w-11 rounded-lg bg-lift ${
                        p.images[0].endsWith(".jpg") ? "object-cover" : "object-contain p-1"
                      }`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-bone">{p.name}</span>
                      <span className="block text-xs text-mute">
                        {categoryById(p.category)?.name ?? "Каталог"}
                        {!inStock(p) ? " · нет в наличии" : ""}
                      </span>
                    </span>
                    <span className="text-sm font-semibold text-gold-2">
                      {formatKopecks(minProductPrice(p))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={submit}
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-gold transition hover:text-gold-2"
            >
              Все результаты: {results.length}{" "}
              {plural(results.length, "товар", "товара", "товаров")}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </Dialog>
  );
}
