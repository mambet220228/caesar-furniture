"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  Info,
  MapPin,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useCart, useCatalog, writeStorage } from "@/components/providers";
import {
  dimensionsLabel,
  priceForVariant,
  variantById,
} from "@/lib/products";
import {
  ASSEMBLY_RATE,
  FREE_LIFT_THRESHOLD,
  LIFT_COST_PER_ITEM_KOPECKS,
  SHOP_DEMO_NOTE,
  type DeliveryMethod,
} from "@/lib/pricing";
import { formatKopecks } from "@/lib/money";
import { getAnalyticsIdentity, trackAnalytics } from "@/lib/analytics-client";
import { COMPANY } from "@/lib/company";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const LAST_ORDER_KEY = "caesar_last_order";

type PaymentId = "receipt" | "online_demo";

interface FormState {
  name: string;
  phone: string;
  email: string;
  method: DeliveryMethod;
  city: string;
  address: string;
  payment: PaymentId;
  comment: string;
  lift: boolean;
  assembly: boolean;
  agree: boolean;
}

const INITIAL: FormState = {
  name: "",
  phone: "",
  email: "",
  method: "courier",
  city: "",
  address: "",
  payment: "receipt",
  comment: "",
  lift: false,
  assembly: false,
  agree: false,
};

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function CheckoutView({ profile }: { profile?: { fullName: string; phone: string; email: string; city: string; address: string } | null }) {
  const cart = useCart();
  const { productById } = useCatalog();
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => ({
    ...INITIAL,
    name: profile?.fullName ?? "",
    phone: profile?.phone ?? "",
    email: profile?.email ?? "",
    city: profile?.city ?? "",
    address: profile?.address ?? "",
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const checkoutTracked = useRef(false);

  useEffect(() => {
    if (!cart.ready || cart.lines.length === 0 || checkoutTracked.current) return;
    checkoutTracked.current = true;
    trackAnalytics("checkout_start", {
      details: { quantity: cart.lines.reduce((sum, line) => sum + line.qty, 0) },
    });
  }, [cart.ready, cart.lines]);

  if (!cart.ready) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="skeleton h-40" />
          <div className="skeleton h-52" />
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
        <h2 className="mt-6 font-display text-2xl font-bold text-bone">Оформлять пока нечего</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-mute">
          Корзина пуста. Выберите товары в каталоге — и возвращайтесь сюда.
        </p>
        <Link href="/catalog" className="btn btn-gold mt-7">
          В каталог
        </Link>
      </div>
    );
  }

  const totals = cart.totals(form.method, { lift: form.lift, assembly: form.assembly });
  const set = (patch: Partial<FormState>) => {
    setForm((f) => ({
      ...f,
      ...patch,
      ...(patch.method === "pickup" ? { lift: false } : {}),
    }));
    const keys = Object.keys(patch);
    setErrors((e) => {
      const next = { ...e };
      for (const k of keys) delete next[k];
      return next;
    });
  };

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "Укажите имя (минимум 2 буквы)";
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 12) e.phone = "Укажите телефон — минимум 10 цифр";
    if (!EMAIL_RE.test(form.email.trim())) e.email = "Проверьте адрес почты";
    if (form.method === "courier") {
      if (form.city.trim().length < 2) e.city = "Укажите город доставки";
      if (form.address.trim().length < 5) e.address = "Укажите улицу, дом и квартиру";
    }
    if (!form.agree) e.agree = "Нужно согласие с условиями обработки данных";
    return e;
  };

  const focusFirst = (e: Record<string, string>) => {
    const order = ["name", "phone", "email", "city", "address", "agree"];
    for (const k of order) {
      if (e[k]) {
        document.getElementById(`co-${k}`)?.focus();
        break;
      }
    }
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busyRef.current) return;
    setBanner(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) {
      focusFirst(e);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...getAnalyticsIdentity(),
          items: cart.lines,
          promo: cart.promo,
          delivery: {
            method: form.method,
            city: form.method === "courier" ? form.city.trim() : "",
            address: form.method === "courier" ? form.address.trim() : "",
          },
          services: {
            lift: form.method === "courier" && form.lift,
            assembly: form.assembly,
          },
          customer: {
            name: form.name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim(),
          },
          payment: form.payment,
          comment: form.comment.trim().slice(0, 500),
          agree: form.agree,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        writeStorage(LAST_ORDER_KEY, data, true);
        cart.clear();
        router.refresh();
        router.push("/order/success");
        return;
      }
      if (data?.code === "STOCK") {
        setBanner("Некоторые варианты закончились. Проверьте корзину и попробуйте снова.");
      } else if (Array.isArray(data?.errors) && data.errors.length) {
        const mapped: Record<string, string> = {};
        for (const err of data.errors) {
          if (err?.field && err?.message) mapped[err.field] = err.message;
        }
        setErrors(mapped);
        focusFirst(mapped);
        setBanner("Проверьте выделенные поля формы.");
      } else {
        setBanner("Не удалось оформить заказ. Попробуйте ещё раз.");
      }
    } catch {
      setBanner("Нет соединения с сервером. Заказ не создан — попробуйте ещё раз.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const inputCls = (k: string) => `input ${errors[k] ? "input-error" : ""}`;
  const ariaErr = (k: string) =>
    errors[k] ? { "aria-invalid": true as const, "aria-describedby": `co-${k}-error` } : {};

  return (
    <form onSubmit={submit} noValidate className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-8">
        <div className="flex items-start gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm leading-relaxed text-gold-2/95" role="note">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>{SHOP_DEMO_NOTE} Данные банковской карты не запрашиваются.</p>
        </div>

        {banner ? (
          <div className="flex items-start gap-3 rounded-2xl border border-red-400/40 bg-red-400/10 p-4 text-sm text-red-200" role="alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>{banner}</p>
          </div>
        ) : null}

        {/* Контакты */}
        <section aria-labelledby="sec-contacts" className="card p-5 sm:p-6">
          <h2 id="sec-contacts" className="font-display text-lg font-bold text-bone">
            Контактные данные
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field id="co-name" label="Имя *" error={errors.name}>
              <input
                id="co-name"
                className={inputCls("name")}
                autoComplete="name"
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="Как к вам обращаться"
                {...ariaErr("name")}
              />
            </Field>
            <Field id="co-phone" label="Телефон *" error={errors.phone}>
              <input
                id="co-phone"
                className={inputCls("phone")}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => set({ phone: e.target.value })}
                placeholder="+7 (___) ___-__-__"
                {...ariaErr("phone")}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field id="co-email" label="Электронная почта *" error={errors.email}>
                <input
                  id="co-email"
                  className={inputCls("email")}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => set({ email: e.target.value })}
                  placeholder="Для подтверждения заказа"
                  {...ariaErr("email")}
                />
              </Field>
            </div>
          </div>
        </section>

        {/* Получение */}
        <section aria-labelledby="sec-delivery" className="card p-5 sm:p-6">
          <h2 id="sec-delivery" className="font-display text-lg font-bold text-bone">
            Способ получения
          </h2>
          <div role="radiogroup" aria-label="Способ получения" className="mt-4 grid gap-3 sm:grid-cols-2">
            {([
              { id: "courier" as const, icon: Truck, title: "Курьер", note: "500 ₽ · бесплатно от 10 000 ₽" },
              { id: "pickup" as const, icon: MapPin, title: "Самовывоз", note: "Бесплатно · Мытищи" },
            ]).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={form.method === opt.id}
                onClick={() => set({ method: opt.id })}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  form.method === opt.id
                    ? "border-gold bg-gold/8"
                    : "border-line hover:border-gold/40"
                }`}
              >
                <opt.icon className={`mt-0.5 h-5 w-5 shrink-0 ${form.method === opt.id ? "text-gold" : "text-mute"}`} aria-hidden />
                <span>
                  <span className="block text-sm font-semibold text-bone">{opt.title}</span>
                  <span className="mt-0.5 block text-xs text-mute">{opt.note}</span>
                </span>
              </button>
            ))}
          </div>

          {form.method === "courier" ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1.6fr]">
              <Field id="co-city" label="Город *" error={errors.city}>
                <input
                  id="co-city"
                  className={inputCls("city")}
                  autoComplete="address-level2"
                  value={form.city}
                  onChange={(e) => set({ city: e.target.value })}
                  placeholder="Москва"
                  {...ariaErr("city")}
                />
              </Field>
              <Field id="co-address" label="Улица, дом, квартира *" error={errors.address}>
                <input
                  id="co-address"
                  className={inputCls("address")}
                  autoComplete="street-address"
                  value={form.address}
                  onChange={(e) => set({ address: e.target.value })}
                  placeholder="Например: Тверская, 1, кв. 10"
                  {...ariaErr("address")}
                />
              </Field>
            </div>
          ) : (
            <p className="mt-4 rounded-xl border border-line bg-lift/60 p-3.5 text-xs leading-relaxed text-mute">
              Шоурум CAESAR FURNITURE: {COMPANY.address}. {COMPANY.hours}.
            </p>
          )}
        </section>

        {/* Оплата */}
        <section aria-labelledby="sec-payment" className="card p-5 sm:p-6">
          <h2 id="sec-payment" className="font-display text-lg font-bold text-bone">
            Способ оплаты
          </h2>
          <div role="radiogroup" aria-label="Способ оплаты" className="mt-4 space-y-3">
            <button
              type="button"
              role="radio"
              aria-checked={form.payment === "receipt"}
              onClick={() => set({ payment: "receipt" })}
              className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition ${
                form.payment === "receipt" ? "border-gold bg-gold/8" : "border-line hover:border-gold/40"
              }`}
            >
              <ShoppingBag className={`mt-0.5 h-5 w-5 shrink-0 ${form.payment === "receipt" ? "text-gold" : "text-mute"}`} aria-hidden />
              <span>
                <span className="block text-sm font-semibold text-bone">При получении</span>
                <span className="mt-0.5 block text-xs text-mute">Наличные или карта при вручении заказа</span>
              </span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={form.payment === "online_demo"}
              onClick={() => set({ payment: "online_demo" })}
              className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition ${
                form.payment === "online_demo" ? "border-gold bg-gold/8" : "border-line hover:border-gold/40"
              }`}
            >
              <CreditCard className={`mt-0.5 h-5 w-5 shrink-0 ${form.payment === "online_demo" ? "text-gold" : "text-mute"}`} aria-hidden />
              <span>
                <span className="block text-sm font-semibold text-bone">Онлайн — пока не подключено</span>
                <span className="mt-0.5 block text-xs text-mute">
                  Платёжная система не подключена: деньги не спишутся, данные карты не нужны
                </span>
              </span>
            </button>
          </div>
        </section>

        {/* Комментарий и согласие */}
        <section aria-labelledby="sec-extra" className="card p-5 sm:p-6">
          <h2 id="sec-extra" className="font-display text-lg font-bold text-bone">
            Дополнительные услуги
          </h2>
          <div className="mt-4 grid gap-3">
            <label className={`flex items-start gap-3 rounded-2xl border p-4 text-sm transition ${form.method === "pickup" ? "cursor-not-allowed opacity-45" : "cursor-pointer"} ${form.lift ? "border-gold bg-gold/8" : "border-line hover:border-gold/40"}`}>
              <input
                id="co-lift"
                type="checkbox"
                checked={form.lift}
                disabled={form.method === "pickup"}
                onChange={(e) => set({ lift: e.target.checked })}
                className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#C8A45D]"
              />
              <span className="flex-1">
                <span className="flex flex-wrap items-center justify-between gap-2 font-semibold text-bone">
                  Подъём на этаж
                  <span className="text-xs font-medium text-gold-2">
                    {formatKopecks(LIFT_COST_PER_ITEM_KOPECKS)} / изделие · бесплатно от {formatKopecks(FREE_LIFT_THRESHOLD)}
                  </span>
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-mute">
                  Доставка от подъезда до квартиры или офиса. Доступно при курьерской доставке.
                </span>
              </span>
            </label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm transition ${form.assembly ? "border-gold bg-gold/8" : "border-line hover:border-gold/40"}`}>
              <input
                id="co-assembly"
                type="checkbox"
                checked={form.assembly}
                onChange={(e) => set({ assembly: e.target.checked })}
                className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#C8A45D]"
              />
              <span className="flex-1">
                <span className="flex flex-wrap items-center justify-between gap-2 font-semibold text-bone">
                  Сборка мебели
                  <span className="text-xs font-medium text-gold-2">
                    {Math.round(ASSEMBLY_RATE * 100)}% от товаров после скидки
                  </span>
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-mute">
                  Сборка корпуса, установка ножек и проверка комплектации. Упаковка остаётся у вас.
                </span>
              </span>
            </label>
          </div>
          <div className="mt-5">
            <label htmlFor="co-comment" className="label">
              Комментарий к заказу
            </label>
            <textarea
              id="co-comment"
              className="input min-h-24 resize-y"
              maxLength={500}
              value={form.comment}
              onChange={(e) => set({ comment: e.target.value })}
              placeholder="Необязательно: пожелания по времени звонка, подъезду и т. п."
            />
          </div>
          <div className="mt-4">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-bone/90">
              <input
                id="co-agree"
                type="checkbox"
                checked={form.agree}
                onChange={(e) => set({ agree: e.target.checked })}
                className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#C8A45D]"
                {...ariaErr("agree")}
              />
              <span>
                Согласен с условиями обработки персональных данных и оформления заказа. *
              </span>
            </label>
            {errors.agree ? (
              <p id="co-agree-error" className="field-error" role="alert">
                {errors.agree}
              </p>
            ) : null}
          </div>
        </section>
      </div>

      {/* Итог */}
      <aside className="card sticky top-24 p-5 lg:top-28" aria-label="Состав заказа">
        <h2 className="font-display text-lg font-bold text-bone">
          Ваш заказ · {totals.itemCount} шт.
        </h2>
        <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
          {lines.map(({ line, product }) => {
            const variant = variantById(product, line.variantId) ?? product.variants[0];
            return (
              <li key={cart.lineKey(line)} className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.images[0]}
                  alt=""
                  className={`h-14 w-11 rounded-lg bg-lift ${
                    product.images[0].endsWith(".jpg") ? "object-cover" : "object-contain p-1"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.83rem] font-medium text-bone">{product.name}</p>
                  <p className="text-xs text-mute">
                    {variant.name} · {line.qty} шт.
                  </p>
                  <p className="text-[0.65rem] text-mute">Ш × Г × В: {dimensionsLabel(product)}</p>
                </div>
                <p className="text-[0.83rem] font-semibold text-bone/90">
                  {formatKopecks(priceForVariant(product, line.variantId) * line.qty)}
                </p>
              </li>
            );
          })}
        </ul>
        <dl className="mt-5 space-y-2.5 border-t border-line/60 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-mute">Товары</dt>
            <dd className="text-bone">{formatKopecks(totals.subtotal)}</dd>
          </div>
          {totals.discount > 0 ? (
            <div className="flex justify-between">
              <dt className="text-mute">Скидка ({cart.promo})</dt>
              <dd className="text-gold-2">−{formatKopecks(totals.discount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-mute">Доставка</dt>
            <dd className="text-bone">{totals.shipping === 0 ? "Бесплатно" : formatKopecks(totals.shipping)}</dd>
          </div>
          {totals.lift > 0 ? (
            <div className="flex justify-between">
              <dt className="text-mute">Подъём на этаж</dt>
              <dd className="text-bone">{formatKopecks(totals.lift)}</dd>
            </div>
          ) : null}
          {totals.assembly > 0 ? (
            <div className="flex justify-between">
              <dt className="text-mute">Сборка мебели</dt>
              <dd className="text-bone">{formatKopecks(totals.assembly)}</dd>
            </div>
          ) : null}
          <div className="gold-hr !my-4" />
          <div className="flex items-baseline justify-between">
            <dt className="font-semibold text-bone">К оплате</dt>
            <dd className="text-2xl font-bold text-gold-2">{formatKopecks(totals.total)}</dd>
          </div>
        </dl>
        <button type="submit" disabled={busy} className="btn btn-gold mt-5 w-full !py-4">
          {busy ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-void/30 border-t-void" aria-hidden />
              Оформляем…
            </>
          ) : (
            <>Подтвердить заказ</>
          )}
        </button>
        <Link href="/cart" className="btn btn-quiet mt-2 w-full">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Вернуться в корзину
        </Link>
      </aside>
    </form>
  );
}
