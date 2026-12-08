"use client";

/* eslint-disable react-hooks/set-state-in-effect -- intentional UI/hydration synchronization */

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ShoppingBag } from "lucide-react";
import { readStorage } from "@/components/providers";
import { LAST_ORDER_KEY } from "@/components/CheckoutView";
import { formatKopecks } from "@/lib/money";
import { COMPANY } from "@/lib/company";

export interface StoredOrder {
  ok: true;
  persisted: boolean;
  order: {
    number: string;
    itemCount: number;
    subtotal: number;
    discount: number;
    shipping: number;
    lift: number;
    assembly: number;
    services: number;
    total: number;
    promo: string | null;
    promoApplied: boolean;
    items: { name: string; variant: string; dimensions: string; qty: number; sum: number }[];
  };
  customer: { name: string; phone: string; email: string };
  delivery: { method: string; label: string; city: string; address: string };
  payment: { id: string; label: string };
}

export function OrderSuccessView() {
  const [data, setData] = useState<StoredOrder | null | undefined>(undefined);

  useEffect(() => {
    const raw = readStorage<StoredOrder>(LAST_ORDER_KEY, true);
    setData(raw && raw.ok && raw.order?.number ? raw : null);
  }, []);

  if (data === undefined) {
    return <div className="skeleton mx-auto h-80 max-w-2xl" />;
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
        <span className="grid h-20 w-20 place-items-center rounded-full border border-gold/30 bg-gold/5 text-gold">
          <ShoppingBag className="h-8 w-8" aria-hidden />
        </span>
        <h1 className="mt-6 font-display text-2xl font-bold text-bone">Здесь появится ваш заказ</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-mute">
          Страница подтверждения показывает последний оформленный заказ. Соберите корзину — и возвращайтесь.
        </p>
        <Link href="/catalog" className="btn btn-gold mt-7">
          Перейти в каталог
        </Link>
      </div>
    );
  }

  const { order, customer, delivery, payment } = data;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        <span className="inline-grid h-20 w-20 place-items-center rounded-full border border-gold/40 bg-gold/10 text-gold">
          <CheckCircle2 className="h-9 w-9" aria-hidden />
        </span>
        <h1 className="h-display mt-6 text-[clamp(1.7rem,4vw,2.4rem)]">Заказ оформлен</h1>
        <p className="mt-3 text-sm text-mute">Номер заказа</p>
        <p className="mt-1 font-mono text-2xl font-bold tracking-[0.14em] text-gold-2">{order.number}</p>
      </div>

      <div className="mt-7 flex items-start gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm leading-relaxed text-gold-2/95" role="note">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>
          {data.persisted
            ? "Заказ сохранён в базе магазина. Онлайн-оплата пока не подключена, поэтому деньги не списаны."
            : "Не удалось подтвердить сохранение заказа. Свяжитесь с менеджером и назовите номер заказа."}{" "}
          Для уточнения деталей:{" "}
          <a href={`tel:${COMPANY.phones[0].href}`} className="font-semibold underline decoration-gold/40 underline-offset-4">
            {COMPANY.phones[0].display}
          </a>
          .
        </p>
      </div>

      <div className="card mt-6 p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-bone">Детали</h2>
        <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wider text-mute">Получатель</dt>
            <dd className="mt-1 text-bone">{customer.name}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-mute">Телефон</dt>
            <dd className="mt-1 text-bone">{customer.phone}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-mute">Почта</dt>
            <dd className="mt-1 text-bone">{customer.email}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-mute">Оплата</dt>
            <dd className="mt-1 text-bone">{payment.label}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-wider text-mute">Получение</dt>
            <dd className="mt-1 text-bone">
              {delivery.label}
              {delivery.city ? ` — ${delivery.city}, ${delivery.address}` : ""}
            </dd>
          </div>
        </dl>
      </div>

      <div className="card mt-4 p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-bone">Состав заказа</h2>
        <ul className="mt-4 space-y-2.5 text-sm">
          {order.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-4">
              <span className="text-bone/90">
                {it.name} <span className="text-mute">· {it.variant} · {it.dimensions} · {it.qty} шт.</span>
              </span>
              <span className="shrink-0 font-medium text-bone">{formatKopecks(it.sum)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-2 border-t border-line/60 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-mute">Товары</dt>
            <dd className="text-bone">{formatKopecks(order.subtotal)}</dd>
          </div>
          {order.discount > 0 ? (
            <div className="flex justify-between">
              <dt className="text-mute">Скидка{order.promo ? ` (${order.promo})` : ""}</dt>
              <dd className="text-gold-2">−{formatKopecks(order.discount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-mute">Доставка</dt>
            <dd className="text-bone">{order.shipping === 0 ? "Бесплатно" : formatKopecks(order.shipping)}</dd>
          </div>
          {order.lift > 0 ? (
            <div className="flex justify-between">
              <dt className="text-mute">Подъём на этаж</dt>
              <dd className="text-bone">{formatKopecks(order.lift)}</dd>
            </div>
          ) : null}
          {order.assembly > 0 ? (
            <div className="flex justify-between">
              <dt className="text-mute">Сборка мебели</dt>
              <dd className="text-bone">{formatKopecks(order.assembly)}</dd>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between pt-1">
            <dt className="font-semibold text-bone">Итого</dt>
            <dd className="text-xl font-bold text-gold-2">{formatKopecks(order.total)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/catalog" className="btn btn-gold">
          Продолжить покупки
        </Link>
        <Link href="/" className="btn btn-ghost">
          На главную
        </Link>
      </div>
    </div>
  );
}
