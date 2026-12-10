"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { ProductCard } from "@/components/ProductCard";
import { Monogram } from "@/components/Monogram";
import {
  inStock,
  minProductPrice,
  type Category,
  type CategoryId,
  type Product,
} from "@/lib/products";
import { useCatalog } from "@/components/providers";
import { plural } from "@/lib/money";
import { trackAnalytics } from "@/lib/analytics-client";

export type SortId = "curated" | "new" | "price-asc" | "price-desc";

interface Filters {
  q: string;
  category: CategoryId | null;
  finishes: string[];
  min: string;
  max: string;
  inStock: boolean;
  onlyNew: boolean;
  sort: SortId;
}

const SORTS: { id: SortId; label: string }[] = [
  { id: "curated", label: "Сначала главное" },
  { id: "new", label: "Сначала новые" },
  { id: "price-asc", label: "Цена: по возрастанию" },
  { id: "price-desc", label: "Цена: по убыванию" },
];

const FINISH_FILTERS = [
  { id: "fabric", label: "Ткань", color: "#77716A", pattern: /букле|шёлк|велюр|рогожка/i },
  { id: "wood", label: "Дерево", color: "#6B4630", pattern: /дуб|орех|ясень|шпон/i },
  { id: "metal", label: "Металл", color: "#B08D57", pattern: /металл|латунь|никель|алюминий/i },
  { id: "ceramic", label: "Керамика / камень", color: "#D8D1C3", pattern: /керами|камень|глазурь/i },
] as const;

const FINISH_IDS = new Set<string>(FINISH_FILTERS.map((f) => f.id));
const SORT_IDS = new Set(SORTS.map((s) => s.id));

function emptyFilters(category: CategoryId | null = null): Filters {
  return {
    q: "",
    category,
    finishes: [],
    min: "",
    max: "",
    inStock: false,
    onlyNew: false,
    sort: "curated",
  };
}

function parseFilters(sp: URLSearchParams, locked: CategoryId | null): Filters {
  const f = emptyFilters(locked);
  const q = sp.get("q");
  if (q) f.q = q.slice(0, 80);
  if (!locked) {
    const c = sp.get("category");
    if (c) f.category = c as CategoryId;
  }
  const finishes = sp.get("finishes");
  if (finishes) f.finishes = finishes.split(",").filter((id) => FINISH_IDS.has(id));
  const min = sp.get("min");
  if (min && /^\d{1,8}$/.test(min)) f.min = min;
  const max = sp.get("max");
  if (max && /^\d{1,8}$/.test(max)) f.max = max;
  f.inStock = sp.get("stock") === "1";
  f.onlyNew = sp.get("new") === "1";
  const sort = sp.get("sort");
  if (sort && SORT_IDS.has(sort as SortId)) f.sort = sort as SortId;
  return f;
}

function buildQS(f: Filters, locked: CategoryId | null): string {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (!locked && f.category) p.set("category", f.category);
  if (f.finishes.length) p.set("finishes", f.finishes.join(","));
  if (f.min.trim()) p.set("min", f.min.trim());
  if (f.max.trim()) p.set("max", f.max.trim());
  if (f.inStock) p.set("stock", "1");
  if (f.onlyNew) p.set("new", "1");
  if (f.sort !== "curated") p.set("sort", f.sort);
  return p.toString();
}

function matchesFinish(product: Product, finishId: string): boolean {
  const filter = FINISH_FILTERS.find((f) => f.id === finishId);
  if (!filter) return true;
  return product.variants.some((variant) => filter.pattern.test(variant.name));
}

function applyFilters(f: Filters, products: Product[], categories: Category[]): Product[] {
  const q = f.q.trim().toLowerCase();
  const words = q ? q.split(/\s+/) : [];
  let min = f.min.trim() ? Math.max(0, Math.floor(Number(f.min))) : null;
  let max = f.max.trim() ? Math.max(0, Math.floor(Number(f.max))) : null;
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

  let list = products.filter((p) => {
    if (f.category && p.category !== f.category) return false;
    if (f.finishes.length && !f.finishes.some((id) => matchesFinish(p, id))) return false;
    const price = minProductPrice(p);
    if (min !== null && price < min * 100) return false;
    if (max !== null && price > max * 100) return false;
    if (f.inStock && !inStock(p)) return false;
    if (f.onlyNew && !p.isNew) return false;
    if (words.length) {
      const hay = [
        p.name,
        categoryNames.get(p.category) ?? "",
        p.description,
        p.composition,
        ...p.tags,
        ...p.variants.map((v) => v.name),
      ]
        .join(" ")
        .toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });

  switch (f.sort) {
    case "new":
      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case "price-asc":
      list = [...list].sort((a, b) => minProductPrice(a) - minProductPrice(b));
      break;
    case "price-desc":
      list = [...list].sort((a, b) => minProductPrice(b) - minProductPrice(a));
      break;
    default:
      list = [...list].sort((a, b) => a.order - b.order);
  }
  return list;
}

function activeCount(f: Filters, locked: CategoryId | null): number {
  return (
    (f.q.trim() ? 1 : 0) +
    f.finishes.length +
    (f.min.trim() || f.max.trim() ? 1 : 0) +
    (f.inStock ? 1 : 0) +
    (f.onlyNew ? 1 : 0) +
    (!locked && f.category ? 1 : 0)
  );
}

function FilterFields({
  value,
  onChange,
  idPrefix,
  showCategories,
  categories,
  priceMin,
  priceMax,
}: {
  value: Filters;
  onChange: (f: Filters) => void;
  idPrefix: string;
  showCategories: boolean;
  categories: Category[];
  priceMin: number;
  priceMax: number;
}) {
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch });
  const toggleInList = (list: string[], item: string) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
  const rangeChip = (min: string, max: string) => value.min === min && value.max === max;

  return (
    <div className="space-y-7">
      <div>
        <label htmlFor={`${idPrefix}-q`} className="label">
          Поиск по каталогу
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden />
          <input
            id={`${idPrefix}-q`}
            type="search"
            value={value.q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Диван, дуб, букле…"
            className="input !pl-10"
            autoComplete="off"
          />
        </div>
      </div>

      {showCategories ? (
        <fieldset>
          <legend className="label">Категория</legend>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className="chip"
                aria-pressed={value.category === c.id}
                onClick={() => set({ category: value.category === c.id ? null : c.id })}
              >
                {c.name}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <fieldset>
        <legend className="label">Цена, ₽</legend>
        <div className="flex items-center gap-2">
          <input
            id={`${idPrefix}-min`}
            aria-label="Цена от"
            inputMode="numeric"
            value={value.min}
            onChange={(e) => set({ min: e.target.value.replace(/[^\d]/g, "").slice(0, 8) })}
            placeholder={String(priceMin)}
            className="input"
          />
          <span aria-hidden className="text-mute">—</span>
          <input
            id={`${idPrefix}-max`}
            aria-label="Цена до"
            inputMode="numeric"
            value={value.max}
            onChange={(e) => set({ max: e.target.value.replace(/[^\d]/g, "").slice(0, 8) })}
            placeholder={String(priceMax)}
            className="input"
          />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button type="button" className="chip !min-h-9 !text-xs" aria-pressed={rangeChip("", "100000")} onClick={() => set({ min: "", max: rangeChip("", "100000") ? "" : "100000" })}>
            до 100 тыс.
          </button>
          <button type="button" className="chip !min-h-9 !text-xs" aria-pressed={rangeChip("100000", "200000")} onClick={() => set(rangeChip("100000", "200000") ? { min: "", max: "" } : { min: "100000", max: "200000" })}>
            100–200 тыс.
          </button>
          <button type="button" className="chip !min-h-9 !text-xs" aria-pressed={rangeChip("200000", "")} onClick={() => set({ min: rangeChip("200000", "") ? "" : "200000", max: "" })}>
            от 200 тыс.
          </button>
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Отделка</legend>
        <div className="flex flex-wrap gap-2">
          {FINISH_FILTERS.map((finish) => (
            <button
              key={finish.id}
              type="button"
              className="chip"
              aria-pressed={value.finishes.includes(finish.id)}
              onClick={() => set({ finishes: toggleInList(value.finishes, finish.id) })}
            >
              <span
                aria-hidden
                className="h-3.5 w-3.5 rounded-full border border-line"
                style={{ backgroundColor: finish.color }}
              />
              {finish.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-3 border-t border-line/60 pt-5">
        <label className="flex cursor-pointer items-center gap-3 text-sm text-bone/90">
          <input
            type="checkbox"
            checked={value.inStock}
            onChange={(e) => set({ inStock: e.target.checked })}
            className="h-[18px] w-[18px] accent-[#C8A45D]"
          />
          Только в наличии
        </label>
        <label className="flex cursor-pointer items-center gap-3 text-sm text-bone/90">
          <input
            type="checkbox"
            checked={value.onlyNew}
            onChange={(e) => set({ onlyNew: e.target.checked })}
            className="h-[18px] w-[18px] accent-[#C8A45D]"
          />
          Новинки
        </label>
      </div>
    </div>
  );
}

function CatalogSortDropdown({ value, onChange }: { value: SortId; onChange: (sort: SortId) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(Math.max(0, SORTS.findIndex((sort) => sort.id === value)));
  const selected = SORTS.find((sort) => sort.id === value) ?? SORTS[0];

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      if (!open) setOpen(true);
      setActive((current) => {
        if (event.key === "Home") return 0;
        if (event.key === "End") return SORTS.length - 1;
        return (current + (event.key === "ArrowDown" ? 1 : SORTS.length - 1)) % SORTS.length;
      });
    } else if (open && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      onChange(SORTS[active].id);
      setOpen(false);
    }
  };

  return (
    <div className="relative ml-auto" onKeyDown={handleKeyDown} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}>
      <span id="catalog-sort-label" className="sr-only">Сортировка</span>
      <button
        type="button"
        aria-labelledby="catalog-sort-label"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="catalog-sort-options"
        onClick={() => { setActive(Math.max(0, SORTS.findIndex((sort) => sort.id === value))); setOpen((current) => !current); }}
        className="flex h-11 min-w-48 items-center justify-between gap-3 rounded-full border border-line bg-lift pl-4 pr-3 text-left text-[0.82rem] font-medium text-bone transition hover:border-gold/50 focus-visible:border-gold"
      >
        <span>{selected.label}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-gold transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open ? (
        <ul id="catalog-sort-options" role="listbox" aria-labelledby="catalog-sort-label" className="absolute right-0 z-30 mt-2 min-w-full overflow-hidden rounded-2xl border border-gold/25 bg-stone p-1.5 shadow-2xl shadow-black/40">
          {SORTS.map((sort, index) => {
            const isSelected = sort.id === value;
            const isActive = index === active;
            return <li
              key={sort.id}
              role="option"
              aria-selected={isSelected}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => { onChange(sort.id); setOpen(false); }}
              className={`cursor-pointer rounded-xl px-3 py-2.5 text-xs transition ${isSelected ? "bg-gold/15 font-semibold text-gold-2" : "text-bone/85"} ${isActive ? "bg-gold/20 text-gold-2" : "hover:bg-gold/10 hover:text-gold-2"}`}
            >{sort.label}{isSelected ? <span className="sr-only"> (выбрано)</span> : null}</li>;
          })}
        </ul>
      ) : null}
    </div>
  );
}

export function CatalogView({
  lockedCategory = null,
  title = "Каталог",
  description,
}: {
  lockedCategory?: CategoryId | null;
  title?: string;
  description?: string;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { products, categories, categoryById } = useCatalog();
  const priceValues = products.map(minProductPrice);
  const priceMin = priceValues.length ? Math.floor(Math.min(...priceValues) / 100 / 1000) * 1000 : 0;
  const priceMax = priceValues.length ? Math.ceil(Math.max(...priceValues) / 100 / 1000) * 1000 : 0;

  const [filters, setFilters] = useState<Filters>(() => parseFilters(searchParams, lockedCategory));
  const [sheetDraft, setSheetDraft] = useState<Filters | null>(null);
  const lastExternal = useRef<string>(searchParams.toString());
  const skipSync = useRef(true);

  useEffect(() => {
    const s = searchParams.toString();
    if (s !== lastExternal.current) {
      lastExternal.current = s;
      skipSync.current = true;
      setFilters(parseFilters(searchParams, lockedCategory));
    }
  }, [searchParams, lockedCategory]);

  const qs = useMemo(() => buildQS(filters, lockedCategory), [filters, lockedCategory]);
  useEffect(() => {
    if (skipSync.current) {
      skipSync.current = false;
      return;
    }
    const target = qs ? `${pathname}?${qs}` : pathname;
    lastExternal.current = qs;
    router.replace(target, { scroll: false });
  }, [qs, pathname, router]);

  useEffect(() => {
    const term = filters.q.trim();
    if (term.length < 2) return;
    const timer = window.setTimeout(() => {
      trackAnalytics("search", { path: pathname, searchTerm: term });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [filters.q, pathname]);

  useEffect(() => {
    const filterCount = activeCount(filters, lockedCategory);
    if (filterCount === 0) return;
    const timer = window.setTimeout(() => {
      trackAnalytics("catalog_filter", {
        path: pathname,
        details: {
          category: filters.category ?? lockedCategory ?? "",
          sort: filters.sort,
          filterCount,
        },
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [
    filters,
    lockedCategory,
    pathname,
  ]);

  const list = useMemo(() => applyFilters(filters, products, categories), [filters, products, categories]);
  const actCount = activeCount(filters, lockedCategory);
  const reset = () => setFilters(emptyFilters(lockedCategory));

  interface Chip {
    key: string;
    label: string;
    remove: () => void;
  }
  const chips: Chip[] = [];
  if (lockedCategory) {
    chips.push({
      key: "cat",
      label: categoryById(lockedCategory)?.name ?? "Категория",
      remove: () => router.replace("/catalog", { scroll: false }),
    });
  } else if (filters.category) {
    chips.push({
      key: "cat",
      label: categoryById(filters.category)?.name ?? "Категория",
      remove: () => setFilters({ ...filters, category: null }),
    });
  }
  if (filters.q.trim())
    chips.push({
      key: "q",
      label: `«${filters.q.trim()}»`,
      remove: () => setFilters({ ...filters, q: "" }),
    });
  for (const id of filters.finishes) {
    const finish = FINISH_FILTERS.find((f) => f.id === id);
    chips.push({
      key: `finish-${id}`,
      label: finish?.label ?? id,
      remove: () => setFilters({ ...filters, finishes: filters.finishes.filter((x) => x !== id) }),
    });
  }
  if (filters.min.trim() || filters.max.trim())
    chips.push({
      key: "price",
      label: `${filters.min.trim() || priceMin}–${filters.max.trim() || priceMax} ₽`,
      remove: () => setFilters({ ...filters, min: "", max: "" }),
    });
  if (filters.inStock)
    chips.push({
      key: "stock",
      label: "В наличии",
      remove: () => setFilters({ ...filters, inStock: false }),
    });
  if (filters.onlyNew)
    chips.push({
      key: "new",
      label: "Новинки",
      remove: () => setFilters({ ...filters, onlyNew: false }),
    });

  const draftListLen = sheetDraft ? applyFilters(sheetDraft, products, categories).length : 0;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">CAESAR FURNITURE</p>
          <h1 className="h-display text-[clamp(1.8rem,4.5vw,2.9rem)]">{title}</h1>
          {description ? (
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-mute">{description}</p>
          ) : null}
        </div>
        <p className="text-sm text-mute" role="status">
          {list.length} {plural(list.length, "товар", "товара", "товаров")}
        </p>
      </div>

      <div className="sticky top-16 z-30 -mx-1 mt-6 flex items-center gap-2 border-y border-line/50 bg-void/90 px-1 py-3 backdrop-blur-md lg:top-[4.5rem]">
        <button
          type="button"
          onClick={() => setSheetDraft(filters)}
          className="btn btn-ghost !min-h-11 lg:hidden"
          aria-label={`Фильтры${actCount ? `, активно: ${actCount}` : ""}`}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          Фильтры
          {actCount ? (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[0.68rem] font-bold text-void">
              {actCount}
            </span>
          ) : null}
        </button>

        <CatalogSortDropdown
          value={filters.sort}
          onChange={(sort) => setFilters({ ...filters, sort })}
        />
      </div>

      {chips.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <span key={chip.key} className="chip chip-active !cursor-default !text-xs">
              {chip.label}
              <button
                type="button"
                onClick={chip.remove}
                aria-label={`Убрать фильтр: ${chip.label}`}
                className="-mr-1 grid h-6 w-6 place-items-center rounded-full transition hover:bg-gold/20"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </span>
          ))}
          <button type="button" onClick={reset} className="btn btn-quiet !text-xs">
            Сбросить всё
          </button>
        </div>
      ) : null}

      <div className="mt-8 grid gap-10 lg:grid-cols-[270px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-32 max-h-[calc(100dvh-9.5rem)] overflow-y-auto pr-3">
            <FilterFields
              value={filters}
              onChange={setFilters}
              idPrefix="f-desk"
              showCategories={!lockedCategory}
              categories={categories}
              priceMin={priceMin}
              priceMax={priceMax}
            />
          </div>
        </aside>

        <section aria-label="Товары">
          {list.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
              <Monogram size={52} className="opacity-50" />
              <h2 className="mt-5 font-display text-2xl font-bold text-bone">Ничего не найдено</h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-mute">
                Такая комбинация фильтров ничего не даёт. Попробуйте убрать часть условий или сбросить их полностью.
              </p>
              <button type="button" onClick={reset} className="btn btn-gold mt-6">
                Сбросить фильтры
              </button>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 xl:grid-cols-3">
              {list.map((p, i) => (
                <li key={p.id}>
                  <ProductCard product={p} priority={i < 3} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Dialog
        open={sheetDraft !== null}
        onClose={() => setSheetDraft(null)}
        label="Фильтры каталога"
        variant="sheet"
      >
        {sheetDraft ? (
          <div className="flex min-h-[60dvh] flex-col">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-stone px-5 py-4">
              <h2 className="font-display text-lg font-bold">Фильтры</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="btn btn-quiet !text-xs"
                  onClick={() => setSheetDraft(emptyFilters(lockedCategory))}
                >
                  Сбросить
                </button>
                <button
                  type="button"
                  onClick={() => setSheetDraft(null)}
                  aria-label="Закрыть фильтры"
                  className="grid h-10 w-10 place-items-center rounded-full text-mute transition hover:bg-lift hover:text-bone"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
            </div>
            <div className="flex-1 px-5 py-6">
              <FilterFields
                value={sheetDraft}
                onChange={setSheetDraft}
                idPrefix="f-mob"
                showCategories={!lockedCategory}
                categories={categories}
                priceMin={priceMin}
                priceMax={priceMax}
              />
            </div>
            <div className="sticky bottom-0 border-t border-line bg-stone px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
              <button
                type="button"
                className="btn btn-gold w-full"
                onClick={() => {
                  setFilters(sheetDraft);
                  setSheetDraft(null);
                }}
              >
                Показать {draftListLen} {plural(draftListLen, "товар", "товара", "товаров")}
              </button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
