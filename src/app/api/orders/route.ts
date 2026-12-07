import { NextResponse } from "next/server";
import {
  dimensionsLabel,
  priceForVariant,
  productById,
  variantById,
  variantStock,
} from "@/lib/products";
import {
  computeTotals,
  validatePromo,
  type DeliveryMethod,
  type ServiceOptions,
} from "@/lib/pricing";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PAYMENTS: Record<string, string> = {
  receipt: "При получении",
  online_demo: "Онлайн (демо, без списания)",
};

interface IncomingLine {
  productId?: unknown;
  variantId?: unknown;
  qty?: unknown;
}

function clean(value: unknown, max = 200): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function orderNumber(): string {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).toUpperCase().slice(2, 4);
  return `CS-${t}${r}`;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, errors: [{ field: "body", message: "Некорректный запрос" }] },
      { status: 400 }
    );
  }

  const customer = (body.customer ?? {}) as Record<string, unknown>;
  const delivery = (body.delivery ?? {}) as Record<string, unknown>;
  const rawServices = (body.services ?? {}) as Record<string, unknown>;

  const name = clean(customer.name, 60);
  const phone = clean(customer.phone, 24);
  const phoneDigits = phone.replace(/\D/g, "");
  const email = clean(customer.email, 120);
  const method: DeliveryMethod = delivery.method === "pickup" ? "pickup" : "courier";
  const city = clean(delivery.city, 80);
  const address = clean(delivery.address, 160);
  const payment =
    typeof body.payment === "string" && PAYMENTS[body.payment] ? body.payment : "receipt";
  const comment = clean(body.comment, 500);
  const promoRaw = clean(body.promo, 32);
  const services: ServiceOptions = {
    lift: method === "courier" && rawServices.lift === true,
    assembly: rawServices.assembly === true,
  };

  // ---------- Валидация данных клиента ----------
  const errors: { field: string; message: string }[] = [];
  if (name.length < 2) errors.push({ field: "name", message: "Укажите имя (минимум 2 буквы)" });
  if (phoneDigits.length < 10 || phoneDigits.length > 12)
    errors.push({ field: "phone", message: "Укажите телефон — минимум 10 цифр" });
  if (!EMAIL_RE.test(email)) errors.push({ field: "email", message: "Проверьте адрес почты" });
  if (method === "courier") {
    if (city.length < 2) errors.push({ field: "city", message: "Укажите город доставки" });
    if (address.length < 5) errors.push({ field: "address", message: "Укажите улицу, дом и квартиру" });
  }
  if (body.agree !== true) errors.push({ field: "agree", message: "Нужно согласие с условиями" });
  if (errors.length) {
    return NextResponse.json({ ok: false, errors }, { status: 400 });
  }

  // ---------- Позиции: цены и остатки берём только из серверного каталога ----------
  const rawLines = Array.isArray(body.items) ? (body.items as IncomingLine[]) : [];
  const merged = new Map<string, { productId: string; variantId: string; qty: number }>();
  for (const l of rawLines.slice(0, 50)) {
    const product = productById(clean(l?.productId, 64));
    if (!product) continue;
    const requestedVariant = clean(l?.variantId, 40);
    const fallbackVariant = product.variants.find((v) => variantStock(product, v.id) > 0);
    const variantId =
      variantStock(product, requestedVariant) > 0 ? requestedVariant : fallbackVariant?.id;
    if (!variantId) continue;
    const qty = Math.min(20, Math.max(1, Math.floor(Number(l?.qty) || 1)));
    const key = `${product.id}|${variantId}`;
    const prev = merged.get(key);
    merged.set(key, {
      productId: product.id,
      variantId,
      qty: prev ? Math.min(20, prev.qty + qty) : qty,
    });
  }
  const lines = [...merged.values()];
  if (!lines.length) {
    return NextResponse.json(
      { ok: false, errors: [{ field: "items", message: "В заказе нет товаров" }] },
      { status: 400 }
    );
  }

  const stockIssues = lines.filter((l) => {
    const p = productById(l.productId)!;
    return variantStock(p, l.variantId) < l.qty;
  });
  if (stockIssues.length) {
    return NextResponse.json(
      {
        ok: false,
        code: "STOCK",
        issues: stockIssues.map((l) => ({ productId: l.productId, variantId: l.variantId })),
      },
      { status: 409 }
    );
  }

  // ---------- Промокод и услуги проверяем на сервере ----------
  const priced = lines.map((l) => {
    const p = productById(l.productId)!;
    return { priceKopecks: priceForVariant(p, l.variantId), qty: l.qty };
  });
  const subtotal = priced.reduce((s, l) => s + l.priceKopecks * l.qty, 0);
  if (promoRaw) {
    const check = validatePromo(promoRaw, subtotal);
    if (!check.ok) {
      return NextResponse.json(
        { ok: false, errors: [{ field: "promo", message: check.message }] },
        { status: 400 }
      );
    }
  }
  const totals = computeTotals(priced, promoRaw || null, method, services);
  const number = orderNumber();

  const orderItems = lines.map((l) => {
    const p = productById(l.productId)!;
    const variant = variantById(p, l.variantId) ?? p.variants[0];
    return {
      name: p.name,
      variant: variant.name,
      dimensions: dimensionsLabel(p),
      qty: l.qty,
      sum: priceForVariant(p, l.variantId) * l.qty,
    };
  });

  // ---------- Сохранение в демо-базу (не обязательно для работы магазина) ----------
  let persisted = false;
  try {
    const { pool } = await import("@/db");
    if (!pool) throw new Error("database_not_configured");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS demo_orders (
        id SERIAL PRIMARY KEY,
        order_number TEXT UNIQUE NOT NULL,
        customer JSONB NOT NULL,
        delivery JSONB NOT NULL,
        payment TEXT NOT NULL,
        comment TEXT NOT NULL DEFAULT '',
        items JSONB NOT NULL,
        promo TEXT,
        subtotal INTEGER NOT NULL,
        discount INTEGER NOT NULL,
        shipping INTEGER NOT NULL,
        services INTEGER NOT NULL DEFAULT 0,
        total INTEGER NOT NULL,
        demo BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await pool.query(
      `INSERT INTO demo_orders
        (order_number, customer, delivery, payment, comment, items, promo, subtotal, discount, shipping, services, total, demo)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,TRUE)`,
      [
        number,
        JSON.stringify({ name, phone, email }),
        JSON.stringify({ method, city, address, services }),
        payment,
        comment,
        JSON.stringify(orderItems),
        totals.promoApplied ? promoRaw.toUpperCase() : null,
        totals.subtotal,
        totals.discount,
        totals.shipping,
        totals.services,
        totals.total,
      ]
    );
    persisted = true;
  } catch {
    persisted = false; // магазин продолжает работать и без базы
  }

  return NextResponse.json({
    ok: true,
    demo: true,
    persisted,
    order: {
      number,
      itemCount: totals.itemCount,
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      lift: totals.lift,
      assembly: totals.assembly,
      services: totals.services,
      total: totals.total,
      promo: totals.promoApplied ? promoRaw.toUpperCase() : null,
      promoApplied: totals.promoApplied,
      items: orderItems,
    },
    customer: { name, phone, email },
    delivery: {
      method,
      label: method === "pickup" ? "Самовывоз (демо-шоурум)" : "Курьерская доставка мебели",
      city,
      address,
      services,
    },
    payment: { id: payment, label: PAYMENTS[payment] },
  });
}
