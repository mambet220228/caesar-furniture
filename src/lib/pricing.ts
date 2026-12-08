import { formatKopecks } from "./money";

/**
 * Единый модуль расчёта стоимости.
 * Используется и на клиенте (корзина, чекаут), и на сервере (API заказа),
 * чтобы итог нельзя было подменить в браузере.
 * Все суммы — в копейках, целые числа.
 */

export const FREE_SHIPPING_THRESHOLD = 1_000_000; // 10 000 ₽
export const COURIER_COST_KOPECKS = 50_000; // 500 ₽
export const LIFT_COST_PER_ITEM_KOPECKS = 150_000; // 1 500 ₽ за единицу мебели
export const FREE_LIFT_THRESHOLD = 15_000_000; // 150 000 ₽ после скидки
export const ASSEMBLY_RATE = 0.1; // 10% от стоимости товаров после скидки
export type DeliveryMethod = "courier" | "pickup";

export interface ServiceOptions {
  lift?: boolean;
  assembly?: boolean;
}

export interface PricedLine {
  priceKopecks: number;
  qty: number;
}

export interface Promo {
  code: string;
  type: "percent" | "fixed";
  /** проценты (0-100) или сумма в копейках */
  value: number;
  minSubtotal: number;
  description: string;
}

/** Промокоды магазина. Правила применяются на сервере. */
export const PROMOS: Promo[] = [
  {
    code: "CAESAR10",
    type: "percent",
    value: 10,
    minSubtotal: 500_000,
    description: "−10% при заказе от 5 000 ₽",
  },
  {
    code: "LAURUS500",
    type: "fixed",
    value: 50_000,
    minSubtotal: 300_000,
    description: "−500 ₽ при заказе от 3 000 ₽",
  },
];

export function findPromo(codeRaw: string): Promo | undefined {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return undefined;
  return PROMOS.find((p) => p.code === code);
}

export type PromoValidation =
  | { ok: true; promo: Promo }
  | { ok: false; message: string };

export function validatePromo(codeRaw: string, subtotal: number): PromoValidation {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return { ok: false, message: "Введите промокод" };
  const promo = findPromo(code);
  if (!promo) return { ok: false, message: "Такого промокода нет" };
  if (subtotal < promo.minSubtotal) {
    return {
      ok: false,
      message: `Промокод действует при заказе от ${formatKopecks(promo.minSubtotal)}`,
    };
  }
  return { ok: true, promo };
}

export interface Totals {
  subtotal: number;
  discount: number;
  shipping: number;
  lift: number;
  assembly: number;
  services: number;
  total: number;
  itemCount: number;
  /** промокод принят и реально применён к текущей сумме */
  promoApplied: boolean;
  promoMessage: string | null;
  freeShipping: boolean;
  /** сколько не хватает до бесплатной доставки (0 если уже достигнуто) */
  freeShippingMissing: number;
}

export function computeTotals(
  lines: PricedLine[],
  promoCode: string | null,
  method: DeliveryMethod,
  services: ServiceOptions = {}
): Totals {
  const subtotal = lines.reduce(
    (sum, l) => sum + Math.max(0, Math.round(l.priceKopecks)) * Math.max(0, l.qty),
    0
  );
  const itemCount = lines.reduce((sum, l) => sum + Math.max(0, l.qty), 0);

  let discount = 0;
  let promoApplied = false;
  let promoMessage: string | null = null;
  if (promoCode) {
    const check = validatePromo(promoCode, subtotal);
    if (check.ok) {
      promoApplied = true;
      discount =
        check.promo.type === "percent"
          ? Math.round((subtotal * check.promo.value) / 100)
          : Math.min(check.promo.value, subtotal);
    } else {
      promoMessage = check.message;
    }
  }
  discount = Math.min(Math.max(0, discount), subtotal);

  const payable = Math.max(0, subtotal - discount);
  const freeShipping =
    method === "pickup" || (payable > 0 && payable >= FREE_SHIPPING_THRESHOLD);
  const shipping =
    payable === 0 || method === "pickup"
      ? 0
      : payable >= FREE_SHIPPING_THRESHOLD
        ? 0
        : COURIER_COST_KOPECKS;
  const freeShippingMissing =
    method === "pickup" || payable === 0
      ? 0
      : Math.max(0, FREE_SHIPPING_THRESHOLD - payable);

  const lift =
    services.lift && method === "courier" && payable < FREE_LIFT_THRESHOLD
      ? itemCount * LIFT_COST_PER_ITEM_KOPECKS
      : 0;
  const assembly = services.assembly ? Math.round(payable * ASSEMBLY_RATE) : 0;
  const servicesTotal = lift + assembly;

  return {
    subtotal,
    discount,
    shipping,
    lift,
    assembly,
    services: servicesTotal,
    total: payable + shipping + servicesTotal,
    itemCount,
    promoApplied,
    promoMessage,
    freeShipping,
    freeShippingMissing,
  };
}

/** Заказ сохраняется в базе; платёжная система пока не подключена. */
export const SHOP_DEMO_NOTE =
  "Заказ сохраняется в базе магазина. Онлайн-оплата пока не подключена, поэтому деньги не списываются.";
