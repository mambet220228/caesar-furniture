"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { useCart, useCatalog, useToast } from "@/components/providers";
import {
  dimensionsLabel,
  priceForVariant,
  variantById,
  variantStock,
} from "@/lib/products";
import { findPromo, validatePromo, FREE_SHIPPING_THRESHOLD, SHOP_DEMO_NOTE } from "@/lib/pricing";
import { formatKopecks } from "@/lib/money";

function PromoBlock() {
  const cart = useCart();
  const toast = useToast();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const totals = cart.totals("courier");

  if (cart.promo) {
    const promo = findPromo(cart.promo);
    return (
      <div className="card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gold/10 text-gold">
              <Tag className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-bone">{cart.promo}</p>
              <p className="text-xs text-mute">{promo?.description ?? "Промокод применён"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              cart.removePromo();
              toast.push({ kind: "info", title: "Промокод удалён" });
            }}
            aria-label="Удалить промокод"
            className="grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-lift hover:text-bone"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {totals.promoMessage ? (
          <p className="mt-3 rounded-lg border border-gold/30 bg-gold/5 px-3 py-2 text-xs leading-relaxed text-gold-2" role="status">
            {totals.promoMessage} — скидка появится, когда сумма достигнет условия.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form
      className="card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const check = validatePromo(value, totals.subtotal);
        if (!check.ok) {
          setError(check.message);
          return;
        }
        cart.applyPromo(check.promo.code);
        setValue("");
        setError(null);
        toast.push({ kind: "ok", title: "Промокод применён", description: check.promo.description });
      }}
    >
      <label htmlFor="promo-input" className="label">
        Промокод
      </label>
      <div className="flex gap-2">
        <input
          id="promo-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Например, CAESAR10"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "promo-error" : "promo-hint"}
          className={`input flex-1 uppercase ${error ? "input-error" : ""}`}
        />
        <button type="submit" className="btn btn-ghost shrink-0">
          Применить
        </button>
      </div>
      {error ? (
        <p id="promo-error" className="field-error" role="alert">
          {error}
        </p>
      ) : (
        <p id="promo-hint" className="mt-2 text-[0.72rem] text-mute">
          Промокоды: CAESAR10 (−10% от 5 000 ₽), LAURUS500 (−500 ₽ от 3 000 ₽)
        </p>
      )}
    </form>
  );
}

export function CartView() {
  const cart = useCart();
  const toast = useToast();
  const { productById } = useCatalog();

  if (!cart.ready) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="skeleton h-32" />
          ))}
        </div>
        <div className="skeleton h-72" />
      </div>
    );
  }

  const lines = cart.lines
    .map((l) => ({ line: l, product: productById(l.productId) }))
    .filter((x): x is { line: (typeof cart.lines)[number]; product: NonNullable<ReturnType<typeof productById>> } => Boolean(x.product));

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
        <span className="grid h-20 w-20 place-items-center rounded-full border border-gold/30 bg-gold/5 text-gold">
          <ShoppingBag className="h-8 w-8" aria-hidden />
        </span>
        <h2 className="mt-6 font-display text-2xl font-bold text-bone">Корзина пока пуста</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-mute">
          Загляните в каталог — там диваны, кресла, столы и свет в эстетике чёрного камня и тёплого золота.
        </p>
        <Link href="/catalog" className="btn btn-gold mt-7">
          Перейти в каталог
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    );
  }

  const totals = cart.totals("courier");
  const progress = Math.min(100, Math.round(((totals.subtotal - totals.discount) / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_370px]">
      <div className="space-y-4">
        <ul className="space-y-4">
          {lines.map(({ line, product }) => {
            const key = cart.lineKey(line);
            const stock = variantStock(product, line.variantId);
            const variant = variantById(product, line.variantId) ?? product.variants[0];
            const price = priceForVariant(product, line.variantId);
            return (
              <li key={key} className="card anim-rise flex gap-4 p-3 sm:p-4">
                <Link href={`/product/${product.slug}`} className="shrink-0" tabIndex={-1}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.images[0]}
                    alt={product.imageAlts[0] ?? product.name}
                    className={`h-28 w-[5.25rem] rounded-xl bg-lift sm:h-32 sm:w-24 ${
                      product.images[0].endsWith(".jpg") ? "object-cover" : "object-contain p-1.5"
                    }`}
                  />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/product/${product.slug}`}
                        className="block truncate text-[0.95rem] font-medium text-bone transition hover:text-gold-2"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-1 text-xs text-mute">
                        {variant.name} · {dimensionsLabel(product)}
                      </p>
                      <p className="mt-1 text-xs text-mute">
                        {formatKopecks(price)} за шт.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        cart.removeLine(key);
                        toast.push({ kind: "info", title: "Удалено из корзины", description: product.name });
                      }}
                      aria-label={`Удалить «${product.name}» (${variant.name}) из корзины`}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-mute transition hover:bg-lift hover:text-red-300"
                    >
                      <Trash2 className="h-[18px] w-[18px]" aria-hidden />
                    </button>
                  </div>
                  <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                    <div>
                      <div className="inline-flex items-center rounded-full border border-line">
                        <button
                          type="button"
                          onClick={() => cart.setQty(key, line.qty - 1)}
                          disabled={line.qty <= 1}
                          aria-label="Уменьшить количество"
                          className="grid h-10 w-10 place-items-center rounded-l-full text-bone transition enabled:hover:bg-lift disabled:opacity-35"
                        >
                          <Minus className="h-4 w-4" aria-hidden />
                        </button>
                        <span className="grid h-10 w-10 place-items-center text-sm font-semibold" aria-live="polite" aria-label={`Количество: ${line.qty}`}>
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => cart.setQty(key, line.qty + 1)}
                          disabled={line.qty >= stock}
                          aria-label="Увеличить количество"
                          className="grid h-10 w-10 place-items-center rounded-r-full text-bone transition enabled:hover:bg-lift disabled:opacity-35"
                        >
                          <Plus className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                      {line.qty >= stock ? (
                        <p className="mt-1.5 text-[0.7rem] text-gold-2/90">Максимум по остатку: {stock}</p>
                      ) : null}
                    </div>
                    <p className="text-base font-semibold text-gold-2">
                      {formatKopecks(price * line.qty)}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <PromoBlock />

        {/* Прогресс до бесплатной доставки */}
        <div className="card p-4" role="status">
          {totals.freeShippingMissing > 0 ? (
            <>
              <p className="text-sm text-bone/90">
                До бесплатной доставки осталось{" "}
                <span className="font-semibold text-gold-2">{formatKopecks(totals.freeShippingMissing)}</span>
              </p>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-shelf" aria-hidden>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-gold to-gold-2 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </>
          ) : (
            <p className="flex items-center gap-2 text-sm text-gold-2">
              <ShieldCheck className="h-4 w-4" aria-hidden />
              Бесплатная курьерская доставка активна
            </p>
          )}
        </div>
      </div>

      {/* Итог */}
      <aside className="card sticky top-24 p-5 lg:top-28" aria-label="Итог заказа">
        <h2 className="font-display text-lg font-bold text-bone">Итого</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-mute">Товары ({totals.itemCount})</dt>
            <dd className="font-medium text-bone">{formatKopecks(totals.subtotal)}</dd>
          </div>
          {totals.discount > 0 ? (
            <div className="flex justify-between gap-3">
              <dt className="text-mute">Скидка по промокоду</dt>
              <dd className="font-medium text-gold-2">−{formatKopecks(totals.discount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-3">
            <dt className="text-mute">Доставка курьером</dt>
            <dd className="font-medium text-bone">
              {totals.shipping === 0 ? "Бесплатно" : formatKopecks(totals.shipping)}
            </dd>
          </div>
          <div className="gold-hr" />
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-sm font-semibold text-bone">К оплате</dt>
            <dd className="text-xl font-bold text-gold-2">{formatKopecks(totals.total)}</dd>
          </div>
        </dl>
        <Link href="/checkout" className="btn btn-gold mt-5 w-full !py-4">
          Оформить заказ
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        <Link href="/catalog" className="btn btn-quiet mt-2 w-full">
          Продолжить покупки
        </Link>
        <p className="mt-4 text-[0.72rem] leading-relaxed text-mute">{SHOP_DEMO_NOTE}</p>
      </aside>
    </div>
  );
}
