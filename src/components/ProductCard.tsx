"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, Heart, ImagePlus } from "lucide-react";
import { discountPercent, dimensionsLabel, inStock, priceForVariant, type Product } from "@/lib/products";
import { formatKopecks } from "@/lib/money";
import { useFavorites, useToast } from "@/components/providers";
import { QuickView } from "@/components/QuickView";
import { RoomFittingModal } from "@/components/RoomFittingModal";

export function ProductCard({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const fav = useFavorites();
  const toast = useToast();
  const [quickOpen, setQuickOpen] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);
  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const active = fav.has(product.id);
  const pct = discountPercent(product);
  const available = inStock(product);
  const price = priceForVariant(product, variantId);

  const toggleFav = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = fav.toggle(product.id);
    toast.push({
      kind: "info",
      title: added ? "В избранном" : "Убрано из избранного",
      description: product.name,
    });
  };

  return (
    <article className="group relative flex flex-col">
      <div className="relative overflow-hidden rounded-2xl border border-line/70 bg-gradient-to-b from-lift to-stone">
        <Link
          href={`/product/${product.slug}`}
          aria-label={`${product.name} — подробнее`}
          className="block"
          tabIndex={-1}
        >
          <div className="relative aspect-[4/5] w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.images[0]}
              alt={product.imageAlts[0] ?? product.name}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              decoding="async"
              className={`h-full w-full transition duration-500 ease-out group-hover:scale-[1.045] ${
                product.images[0].endsWith(".jpg") ? "object-cover" : "object-contain p-5"
              }`}
            />
          </div>
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.isNew ? (
            <span className="rounded-full bg-gold px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-void">
              New
            </span>
          ) : null}
          {pct ? (
            <span className="rounded-full border border-gold/50 bg-void/80 px-2.5 py-1 text-[0.62rem] font-bold tracking-[0.14em] text-gold-2">
              −{pct}%
            </span>
          ) : null}
        </div>

        {!available ? (
          <div className="absolute inset-x-0 bottom-0 bg-void/85 py-2.5 text-center text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-mute backdrop-blur-sm">
            Нет в наличии
          </div>
        ) : null}

        <button
          type="button"
          onClick={toggleFav}
          aria-pressed={active}
          aria-label={active ? `Убрать «${product.name}» из избранного` : `Добавить «${product.name}» в избранное`}
          className="absolute right-2.5 top-2.5 grid h-11 w-11 place-items-center rounded-full bg-void/55 text-bone backdrop-blur-sm transition hover:bg-void/80 hover:text-gold-2"
        >
          <Heart
            className={`h-[1.15rem] w-[1.15rem] transition ${active ? "fill-gold text-gold" : ""}`}
            aria-hidden
          />
        </button>

        {available ? (
          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            aria-label={`Быстрый просмотр: ${product.name}`}
            className="absolute bottom-2.5 right-2.5 grid h-11 w-11 place-items-center rounded-full bg-void/55 text-bone backdrop-blur-sm transition hover:bg-gold hover:text-void"
          >
            <Eye className="h-[1.15rem] w-[1.15rem]" aria-hidden />
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1 px-0.5 pt-3">
        <Link
          href={`/product/${product.slug}`}
          className="text-[0.95rem] font-medium leading-snug text-bone transition-colors hover:text-gold-2"
        >
          {product.name}
        </Link>
        <p className="text-[0.72rem] text-mute">Ш × Г × В: {dimensionsLabel(product)}</p>
        <div className="flex items-center gap-2">
          <p className="text-[0.95rem] font-semibold text-gold-2">{formatKopecks(price)}</p>
          {product.oldPriceKopecks ? (
            <p className="text-[0.8rem] text-mute line-through">{formatKopecks(product.oldPriceKopecks)}</p>
          ) : null}
        </div>
        <div className="mt-1 flex flex-wrap gap-1.5" aria-label="Варианты отделки">
          {product.variants.map((variant) => (
            <button
              key={variant.id}
              type="button"
              onClick={() => setVariantId(variant.id)}
              aria-pressed={variantId === variant.id}
              aria-label={`${variant.name}${variant.inStock ? "" : ", нет в наличии"}`}
              title={variant.name}
              className={`h-6 w-6 rounded-full border-2 transition ${
                variantId === variant.id ? "border-gold ring-2 ring-gold/25" : "border-line hover:border-mute"
              } ${variant.inStock ? "" : "opacity-45"}`}
              style={{ backgroundColor: variant.colorHex }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setRoomOpen(true)}
          className="mt-2 inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-line px-3 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-bone/85 transition hover:border-gold/60 hover:text-gold-2"
        >
          <ImagePlus className="h-3.5 w-3.5 text-gold" aria-hidden />
          Примерить в комнате
        </button>
      </div>

      <QuickView product={product} open={quickOpen} onClose={() => setQuickOpen(false)} />
      {roomOpen ? (
        <RoomFittingModal product={product} open onClose={() => setRoomOpen(false)} />
      ) : null}
    </article>
  );
}
