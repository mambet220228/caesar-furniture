import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { sql } from "drizzle-orm";
import { db, ensureDatabase } from "@/db";
import {
  orderItems as orderItemsTable,
  orders,
  orderStatusHistory,
  stockMovements,
  analyticsEvents,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { dimensionsLabel, priceForVariant, variantStock } from "@/lib/products";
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
  online_demo: "Онлайн (не подключено, без списания)",
};

interface IncomingLine {
  productId?: unknown;
  variantId?: unknown;
  qty?: unknown;
}

class StockError extends Error {}

function clean(value: unknown, max = 200): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function orderNumber(): string {
  const t = Date.now().toString(36).toUpperCase();
  const r = randomUUID().replace(/[-]/g, "").slice(0, 4).toUpperCase();
  return `CS-${t}${r}`;
}

function storedVariantId(productId: string, variantId: string) {
  return `${productId}:${variantId}`;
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
  const analyticsVisitorId = clean(body.visitorId, 64);
  const analyticsSessionId = clean(body.sessionId, 64);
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

  // ---------- Позиции: цены и остатки берём только из SQLite ----------
  const { products } = await getCatalog();
  const productById = new Map(products.map((product) => [product.id, product]));
  const rawLines = Array.isArray(body.items) ? (body.items as IncomingLine[]) : [];
  const merged = new Map<string, { productId: string; variantId: string; qty: number }>();
  for (const line of rawLines.slice(0, 50)) {
    const product = productById.get(clean(line?.productId, 64));
    if (!product) continue;
    const requestedVariant = clean(line?.variantId, 80);
    const fallbackVariant = product.variants.find((variant) => variantStock(product, variant.id) > 0);
    const variantId =
      variantStock(product, requestedVariant) > 0 ? requestedVariant : fallbackVariant?.id;
    if (!variantId) continue;
    const qty = Math.min(20, Math.max(1, Math.floor(Number(line?.qty) || 1)));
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

  const stockIssues = lines.filter((line) => {
    const product = productById.get(line.productId)!;
    return variantStock(product, line.variantId) < line.qty;
  });
  if (stockIssues.length) {
    return NextResponse.json(
      {
        ok: false,
        code: "STOCK",
        issues: stockIssues.map((line) => ({ productId: line.productId, variantId: line.variantId })),
      },
      { status: 409 }
    );
  }

  // ---------- Промокод и услуги проверяем на сервере ----------
  const priced = lines.map((line) => {
    const product = productById.get(line.productId)!;
    return { priceKopecks: priceForVariant(product, line.variantId), qty: line.qty };
  });
  const subtotal = priced.reduce((sum, line) => sum + line.priceKopecks * line.qty, 0);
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

  const orderItems = lines.map((line) => {
    const product = productById.get(line.productId)!;
    const variant = product.variants.find((item) => item.id === line.variantId) ?? product.variants[0];
    return {
      name: product.name,
      variant: variant.name,
      dimensions: dimensionsLabel(product),
      qty: line.qty,
      sum: priceForVariant(product, line.variantId) * line.qty,
    };
  });

  // ---------- Заказ, списание остатков и история — одна транзакция ----------
  const orderId = randomUUID();
  let orderUserId: string | null = null;
  let orderIsAdmin = false;
  try {
    await ensureDatabase();
    const user = await getCurrentUser();
    orderUserId = user?.id ?? null;
    orderIsAdmin = user?.role === "admin";

    await db.transaction(async (tx) => {
      for (const line of lines) {
        const result = await tx.run(sql`
          UPDATE product_variants
          SET stock = stock - ${line.qty},
              in_stock = CASE WHEN stock - ${line.qty} > 0 THEN 1 ELSE 0 END
          WHERE id = ${storedVariantId(line.productId, line.variantId)}
            AND stock >= ${line.qty}
        `);
        if (Number(result.rowsAffected) !== 1) throw new StockError();
      }

      const itemRows = lines.map((line, index) => {
        const product = productById.get(line.productId)!;
        const unitPrice = priceForVariant(product, line.variantId);
        return {
          id: randomUUID(),
          orderId,
          productId: line.productId,
          variantId: storedVariantId(line.productId, line.variantId),
          name: orderItems[index].name,
          variantName: orderItems[index].variant,
          qty: line.qty,
          priceKopecks: unitPrice,
          sumKopecks: unitPrice * line.qty,
        };
      });

      await tx.insert(orders).values({
        id: orderId,
        orderNumber: number,
        userId: user?.id ?? null,
        customer: JSON.stringify({ name, phone, email }),
        delivery: JSON.stringify({ method, city, address, services }),
        payment,
        comment,
        items: JSON.stringify(orderItems),
        promo: totals.promoApplied ? promoRaw.toUpperCase() : null,
        subtotal: totals.subtotal,
        discount: totals.discount,
        shipping: totals.shipping,
        services: totals.services,
        total: totals.total,
        status: "new",
        stockRestored: false,
      });
      await tx.insert(orderItemsTable).values(itemRows);
      await tx.insert(orderStatusHistory).values({
        id: randomUUID(),
        orderId,
        fromStatus: null,
        toStatus: "new",
        changedByUserId: user?.id ?? null,
        changedByName: user?.fullName ?? "Покупатель",
        comment: "Заказ создан",
      });
      await tx.insert(stockMovements).values(
        lines.map((line) => ({
          id: randomUUID(),
          productId: line.productId,
          variantId: storedVariantId(line.productId, line.variantId),
          change: -line.qty,
          reason: "order",
          orderId,
          comment: `Заказ ${number}`,
        }))
      );
    });
  } catch (error) {
    if (error instanceof StockError) {
      return NextResponse.json(
        {
          ok: false,
          code: "STOCK",
          issues: lines.map((line) => ({ productId: line.productId, variantId: line.variantId })),
        },
        { status: 409 }
      );
    }
    console.error("order_persist", error);
    return NextResponse.json(
      {
        ok: false,
        code: "DATABASE",
        errors: [{ field: "form", message: "Не удалось сохранить заказ. Попробуйте ещё раз." }],
      },
      { status: 503 }
    );
  }

  try {
    if (!orderIsAdmin && /^[a-zA-Z0-9-]{16,64}$/.test(analyticsVisitorId) && /^[a-zA-Z0-9-]{16,64}$/.test(analyticsSessionId)) {
      await db.insert(analyticsEvents).values({
        id: randomUUID(),
        visitorId: analyticsVisitorId,
        sessionId: analyticsSessionId,
        userId: orderUserId,
        orderId,
        event: "order_placed",
        path: "/checkout",
        productName: orderItems.map((item) => `${item.name} × ${item.qty}`).join(", ").slice(0, 500),
        details: JSON.stringify({
          orderNumber: number,
          totalKopecks: totals.total,
          itemCount: totals.itemCount,
          items: orderItems,
        }),
        durationMs: 0,
      });
    }
  } catch (error) {
    console.error("analytics_order_event", error);
  }

  revalidatePath("/", "layout");

  return NextResponse.json({
    ok: true,
    persisted: true,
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
      label: method === "pickup" ? "Самовывоз из шоурума в Мытищах" : "Курьерская доставка мебели",
      city,
      address,
      services,
    },
    payment: { id: payment, label: PAYMENTS[payment] },
  });
}
