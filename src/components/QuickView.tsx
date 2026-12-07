"use client";

/* eslint-disable react-hooks/set-state-in-effect -- intentional UI/hydration synchronization */

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { ArrowRight, ImagePlus, ShoppingBag, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { RoomFittingModal } from "@/components/RoomFittingModal";
import {
  dimensionsLabel,
  priceForVariant,
  variantById,
  variantStock,
  type Product,
} from "@/lib/products";
import { formatKopecks } from "@/lib/money";
import { useCart, useToast } from "@/components/providers";

/** Быстрый просмотр с выбором отделки. */
export function QuickView({
  product,
  open,
  onClose,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
}) {
  const cart = useCart();
  const toast = useToast();
  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [roomOpen, setRoomOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const errId = useId();

  useEffect(() => {
    if (open) {
      const initial = product.variants.find((v) => v.inStock) ?? product.variants[0];
      setVariantId(initial.id);
      setError(null);
    }
  }, [open, product]);

  const variant = variantById(product, variantId) ?? product.variants[0];
  const stock = variantStock(product, variant.id);
  const price = priceForVariant(product, variant.id);

  const add = () => {
    if (!variant.inStock || stock <= 0) {
      setError("Этой отделки сейчас нет в наличии");
      return;
    }
    cart.addLine(product, variant.id, 1);
    onClose();
    toast.push({
      kind: "ok",
      title: "Добавлено в корзину",
      description: `${product.name} · ${variant.name}`,
      action: { href: "/cart", label: "Перейти в корзину" },
    });
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} label={product.name} labelledBy={titleId} panelClassName="max-w-2xl">
        <div className="grid sm:grid-cols-[1fr_1.15fr]">
          <div className="relative max-sm:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.images[0]}
              alt={product.imageAlts[0] ?? product.name}
              className={`h-full w-full rounded-l-2xl bg-lift ${
                product.images[0].endsWith(".jpg") ? "object-cover" : "object-contain p-8"
              }`}
            />
          </div>
          <div className="relative flex flex-col p-5 sm:p-6">
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть быстрый просмотр"
              className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full text-mute transition hover:bg-lift hover:text-bone"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.images[0]}
              alt={product.imageAlts[0] ?? product.name}
              className={`mb-4 aspect-[4/5] w-full rounded-xl bg-lift sm:hidden ${
                product.images[0].endsWith(".jpg") ? "object-cover" : "object-contain p-6"
              }`}
            />

            <h2 id={titleId} className="font-display pr-10 text-xl font-bold leading-tight text-bone">
              <Link href={`/product/${product.slug}`} onClick={onClose} className="transition hover:text-gold-2">
                {product.name}
              </Link>
            </h2>
            <p className="mt-2 text-lg font-semibold text-gold-2">{formatKopecks(price)}</p>
            <p className="mt-1 text-xs text-mute">Ш × Г × В: {dimensionsLabel(product)}</p>

            <div className="mt-4">
              <p className="label">Отделка — {variant.name}</p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setVariantId(item.id);
                      setError(null);
                    }}
                    aria-pressed={variantId === item.id}
                    aria-label={`${item.name}${item.inStock ? "" : ", нет в наличии"}`}
                    title={item.name}
                    className={`h-9 w-9 rounded-full border-2 transition ${
                      variantId === item.id ? "border-gold" : "border-line hover:border-mute"
                    } ${item.inStock ? "" : "opacity-45"}`}
                    style={{ backgroundColor: item.colorHex }}
                  />
                ))}
              </div>
            </div>

            {error ? (
              <p id={errId} className="field-error" role="alert">
                {error}
              </p>
            ) : null}
            {stock > 0 && stock <= 3 ? (
              <p className="mt-2 text-xs text-gold-2/90">Осталось немного: {stock} шт.</p>
            ) : null}

            <div className="mt-auto pt-5">
              <button type="button" onClick={add} disabled={!variant.inStock} className="btn btn-gold w-full">
                <ShoppingBag className="h-4 w-4" aria-hidden />
                {variant.inStock ? "В корзину" : "Нет в наличии"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setRoomOpen(true);
                }}
                className="btn btn-ghost mt-2 w-full"
              >
                <ImagePlus className="h-4 w-4 text-gold" aria-hidden />
                Примерить в комнате
              </button>
              <Link
                href={`/product/${product.slug}`}
                onClick={onClose}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-mute transition hover:text-gold-2"
              >
                Полная карточка товара
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </Dialog>
      {roomOpen ? (
        <RoomFittingModal product={product} open onClose={() => setRoomOpen(false)} />
      ) : null}
    </>
  );
}
