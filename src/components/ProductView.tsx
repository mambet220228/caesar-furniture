"use client";

/* eslint-disable react-hooks/set-state-in-effect -- intentional UI/hydration synchronization */

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImagePlus,
  RefreshCcw,
  Ruler,
  ShoppingBag,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { RoomFittingModal } from "@/components/RoomFittingModal";
import { SizeGuide } from "@/components/SizeGuide";
import { useCart, useFavorites, useRecent, useToast } from "@/components/providers";
import {
  categoryById,
  discountPercent,
  dimensionsLabel,
  priceForVariant,
  variantById,
  variantStock,
  type Product,
} from "@/lib/products";
import { formatKopecks, plural } from "@/lib/money";

function Lightbox({
  product,
  variantId,
  index,
  setIndex,
  open,
  onClose,
}: {
  product: Product;
  variantId: string;
  index: number;
  setIndex: (i: number) => void;
  open: boolean;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    if (open) setZoom(false);
  }, [open, index]);

  const prev = () => setIndex((index - 1 + product.images.length) % product.images.length);
  const next = () => setIndex((index + 1) % product.images.length);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      label={`Фотографии: ${product.name}`}
      variant="free"
      panelClassName="w-auto max-w-[94vw]"
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => setZoom((z) => !z)}
          aria-label={zoom ? "Уменьшить изображение" : "Увеличить изображение"}
          className="block overflow-hidden rounded-2xl bg-lift"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.images[index]}
            alt={product.imageAlts[index] ?? product.name}
            className={`max-h-[86dvh] max-w-[94vw] object-contain transition-transform duration-300 ${
              zoom ? "scale-[1.75] cursor-zoom-out" : "cursor-zoom-in"
            }`}
          />
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть просмотр"
          className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-void/70 text-bone backdrop-blur transition hover:bg-lift"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>

        {product.images.length > 1 ? (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Предыдущее фото"
              className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-void/70 text-bone backdrop-blur transition hover:bg-lift"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Следующее фото"
              className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-void/70 text-bone backdrop-blur transition hover:bg-lift"
            >
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </>
        ) : null}

        <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-void/70 px-3 py-1 text-xs text-bone backdrop-blur">
          {index + 1} / {product.images.length}
        </p>
      </div>
    </Dialog>
  );
}

export function ProductView({
  product,
  children,
}: {
  product: Product;
  children?: React.ReactNode;
}) {
  const cart = useCart();
  const fav = useFavorites();
  const toast = useToast();
  const recent = useRecent();

  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [index, setIndex] = useState(0);
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [error, setError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const [sizeGuide, setSizeGuide] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);

  const stripRef = useRef<HTMLDivElement | null>(null);
  const variantGroupRef = useRef<HTMLDivElement | null>(null);
  const errId = useId();
  const variantLabelId = useId();

  useEffect(() => {
    recent.add(product.slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.slug]);

  const selectedVariant = variantById(product, variantId) ?? product.variants[0];
  const selectedStock = variantStock(product, selectedVariant.id);
  const available = selectedVariant.inStock && selectedStock > 0;
  const price = priceForVariant(product, selectedVariant.id);
  const pct = discountPercent(product);
  const favActive = fav.has(product.id);

  const add = () => {
    if (!available) {
      setError("Этой отделки сейчас нет в наличии");
      variantGroupRef.current?.focus();
      return;
    }
    cart.addLine(product, selectedVariant.id, 1);
    toast.push({
      kind: "ok",
      title: "Добавлено в корзину",
      description: `${product.name} · ${selectedVariant.name}`,
      action: { href: "/cart", label: "Перейти в корзину" },
    });
  };

  const onStripScroll = () => {
    const el = stripRef.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(i);
  };

  const category = categoryById(product.category);

  return (
    <div className="grid gap-10 lg:grid-cols-[1.02fr_1fr] xl:gap-16">
      {/* --------------------- Галерея --------------------- */}
      <div>
        <div className="relative md:hidden">
          <div
            ref={stripRef}
            onScroll={onStripScroll}
            className="no-hover-scrollbar flex snap-x snap-mandatory overflow-x-auto"
            aria-label="Галерея изображений товара"
          >
            {product.images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setLightbox(true)}
                aria-label={`Открыть фото ${i + 1} на весь экран`}
                className="w-full shrink-0 snap-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.images[i]}
                  alt={product.imageAlts[i] ?? product.name}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  decoding="async"
                  className={`aspect-[4/5] w-full rounded-2xl border border-line/60 bg-lift ${
                    product.images[i].endsWith(".jpg") ? "object-cover" : "object-contain p-8"
                  }`}
                />
              </button>
            ))}
          </div>
          {product.images.length > 1 ? (
            <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
              {product.images.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index ? "w-5 bg-gold" : "w-1.5 bg-line"
                  }`}
                />
              ))}
            </div>
          ) : null}
        </div>

        <div className="hidden gap-4 md:flex">
          {product.images.length > 1 ? (
            <div className="flex w-[76px] shrink-0 flex-col gap-3">
              {product.images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-current={i === index}
                  aria-label={`Фото ${i + 1}: ${product.imageAlts[i] ?? product.name}`}
                  className={`overflow-hidden rounded-xl border-2 bg-lift transition ${
                    i === index ? "border-gold" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.images[i]}
                    alt=""
                    className={`aspect-[3/4] w-full ${
                      product.images[i].endsWith(".jpg") ? "object-cover" : "object-contain p-2"
                    }`}
                  />
                </button>
              ))}
            </div>
          ) : null}
          <div className="relative flex-1">
            <button
              type="button"
              onClick={() => setLightbox(true)}
              aria-label="Увеличить изображение"
              className="group/img relative block w-full overflow-hidden rounded-2xl border border-line/60 bg-gradient-to-b from-lift to-stone"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.images[index]}
                alt={product.imageAlts[index] ?? product.name}
                fetchPriority="high"
                decoding="async"
                className={`anim-rise aspect-[4/5] w-full ${
                  product.images[index].endsWith(".jpg") ? "object-cover" : "object-contain p-10"
                }`}
              />
              <span className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-void/60 text-bone backdrop-blur transition group-hover/img:bg-gold group-hover/img:text-void">
                <ZoomIn className="h-[18px] w-[18px]" aria-hidden />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* --------------------- Информация --------------------- */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <p className="eyebrow mb-2">
          <Link href={`/catalog/${category.id}`} className="transition hover:text-gold-2">
            {category.name}
          </Link>
        </p>
        <h1 className="h-display text-[clamp(1.7rem,4.5vw,2.7rem)]">{product.name}</h1>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-2xl font-semibold text-gold-2">{formatKopecks(price)}</p>
          {product.oldPriceKopecks ? (
            <>
              <p className="text-base text-mute line-through">{formatKopecks(product.oldPriceKopecks)}</p>
              {pct ? (
                <span className="rounded-full border border-gold/50 px-2.5 py-1 text-[0.7rem] font-bold text-gold-2">
                  −{pct}%
                </span>
              ) : null}
            </>
          ) : null}
        </div>

        <p className="mt-2 text-xs uppercase tracking-[0.18em] text-mute">
          Артикул: {product.id.toUpperCase()}
        </p>

        <div className="mt-3 flex items-center gap-2 text-sm" role="status">
          {available ? (
            <>
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
              <span className="text-bone/85">В наличии</span>
              {selectedStock <= 3 ? (
                <span className="text-gold-2">
                  · осталось {selectedStock} {plural(selectedStock, "шт.", "шт.", "шт.")}
                </span>
              ) : null}
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full bg-mute" aria-hidden />
              <span className="text-mute">Выбранная отделка нет в наличии</span>
            </>
          )}
        </div>

        <div className="mt-6">
          <p id={variantLabelId} className="label">
            Отделка — {selectedVariant.name}
          </p>
          <div
            ref={variantGroupRef}
            role="group"
            aria-labelledby={variantLabelId}
            aria-describedby={error ? errId : undefined}
            tabIndex={-1}
            className={`flex flex-wrap gap-2.5 rounded-xl outline-none ${error ? "ring-1 ring-red-400/60" : ""} p-0.5`}
          >
            {product.variants.map((variant) => {
              const out = !variant.inStock;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => {
                    setVariantId(variant.id);
                    setError(null);
                  }}
                  aria-pressed={selectedVariant.id === variant.id}
                  aria-label={`${variant.name}${out ? ", нет в наличии" : ""}`}
                  title={`${variant.name}${out ? " — нет в наличии" : ""}`}
                  className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 text-xs font-medium transition ${
                    selectedVariant.id === variant.id
                      ? "border-gold bg-gold/12 text-gold-2"
                      : "border-line text-bone hover:border-gold/60 hover:text-gold-2"
                  } ${out ? "opacity-55" : ""}`}
                >
                  <span
                    aria-hidden
                    className="h-5 w-5 rounded-full border border-line"
                    style={{ backgroundColor: variant.colorHex }}
                  />
                  {variant.name}
                </button>
              );
            })}
          </div>
          {selectedVariant.priceDelta !== 0 ? (
            <p className="mt-2 text-xs text-mute">
              В цену включено: {formatKopecks(price)}
              {selectedVariant.priceDelta > 0 ? " · доплата за отделку включена" : ""}
            </p>
          ) : null}
          {error ? (
            <p id={errId} className="field-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <div className="mt-6 rounded-2xl border border-line/70 bg-lift/50 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="label !mb-1">Габариты · Ш × Г × В</p>
              <p className="text-sm font-semibold text-bone">{dimensionsLabel(product)}</p>
            </div>
            <button
              type="button"
              onClick={() => setSizeGuide(true)}
              className="inline-flex items-center gap-1.5 text-[0.78rem] font-medium text-mute transition hover:text-gold-2"
            >
              <Ruler className="h-4 w-4" aria-hidden />
              Схема
            </button>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={add}
            disabled={!available}
            className="btn btn-gold flex-1 !py-4"
          >
            <ShoppingBag className="h-[18px] w-[18px]" aria-hidden />
            {available ? `В корзину — ${formatKopecks(price)}` : "Нет в наличии"}
          </button>
          <button
            type="button"
            onClick={() => {
              const added = fav.toggle(product.id);
              toast.push({
                kind: "info",
                title: added ? "В избранном" : "Убрано из избранного",
                description: product.name,
              });
            }}
            aria-pressed={favActive}
            aria-label={favActive ? "Убрать из избранного" : "Добавить в избранное"}
            className={`btn btn-ghost !px-4 !py-4 ${favActive ? "border-gold/60 text-gold" : ""}`}
          >
            <Heart className={`h-5 w-5 ${favActive ? "fill-gold" : ""}`} aria-hidden />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setRoomOpen(true)}
          className="btn btn-ghost mt-3 w-full !py-4"
        >
          <ImagePlus className="h-[18px] w-[18px] text-gold" aria-hidden />
          Примерить в комнате
        </button>

        <div className="mt-6 space-y-2.5 rounded-2xl border border-line/70 bg-lift/50 p-4 text-[0.83rem] text-mute">
          <p className="flex items-center gap-2.5">
            <Truck className="h-4 w-4 shrink-0 text-gold" aria-hidden />
            Курьер — 500 ₽, бесплатно от 10 000 ₽ · подъём и сборка рассчитываются отдельно
          </p>
          <p className="flex items-center gap-2.5">
            <RefreshCcw className="h-4 w-4 shrink-0 text-gold" aria-hidden />
            Возврат и обмен — 14 дней.{" "}
            <Link href="/returns" className="underline underline-offset-2 transition hover:text-gold-2">
              Подробнее
            </Link>
          </p>
        </div>

        <div className="mt-6">
          {[
            {
              title: "Описание",
              body: <p>{product.description}</p>,
              defaultOpen: true,
            },
            {
              title: "Материалы и уход",
              body: (
                <>
                  <p className="font-medium text-bone/90">{product.composition}</p>
                  <p className="mt-2">{product.care}</p>
                </>
              ),
            },
            {
              title: "Доставка и возврат",
              body: (
                <>
                  <p>
                    Демонстрационные условия: курьерская доставка по России — 500 ₽, бесплатно при
                    заказе от 10 000 ₽. Самовывоз из демо-шоурума — бесплатно. Подъём на этаж —
                    1 500 ₽ за изделие, сборка — 10% от стоимости товаров после скидки.
                  </p>
                  <p className="mt-2">
                    <Link href="/delivery" className="font-medium text-gold-2 underline underline-offset-2">
                      Условия доставки
                    </Link>
                    {" · "}
                    <Link href="/returns" className="font-medium text-gold-2 underline underline-offset-2">
                      Возврат и обмен
                    </Link>
                  </p>
                </>
              ),
            },
          ].map((sec) => (
            <details
              key={sec.title}
              open={sec.defaultOpen}
              className="group border-b border-line/60"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[0.92rem] font-semibold text-bone transition hover:text-gold-2 [&::-webkit-details-marker]:hidden">
                {sec.title}
                <ChevronDown className="h-4 w-4 shrink-0 text-mute transition-transform duration-300 group-open:rotate-180" aria-hidden />
              </summary>
              <div className="pb-5 text-sm leading-relaxed text-mute">{sec.body}</div>
            </details>
          ))}
        </div>
      </div>

      <Lightbox
        product={product}
        variantId={selectedVariant.id}
        index={index}
        setIndex={setIndex}
        open={lightbox}
        onClose={() => setLightbox(false)}
      />
      <SizeGuide product={product} open={sizeGuide} onClose={() => setSizeGuide(false)} />
      {roomOpen ? (
        <RoomFittingModal product={product} open onClose={() => setRoomOpen(false)} />
      ) : null}
      {children}
    </div>
  );
}
