import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db, ensureDatabase } from "@/db";
import { analyticsEvents } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { priceForVariant } from "@/lib/products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_EVENTS = new Set([
  "page_view",
  "page_time",
  "product_view",
  "favorite_add",
  "favorite_remove",
  "cart_add",
  "cart_remove",
  "cart_quantity",
  "search",
  "catalog_filter",
  "checkout_start",
  "login",
  "registration",
]);
const ID_RE = /^[a-zA-Z0-9-]{16,64}$/;
const PAGE_RE = /^\/[a-zA-Z0-9/_-]{0,238}$/;

function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanDetails(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const input = value as Record<string, unknown>;
  const result: Record<string, string | number | boolean | null> = {};
  for (const key of ["variantId", "quantity", "previousQuantity", "sort", "category", "filterCount"]) {
    const item = input[key];
    if (typeof item === "string") result[key] = item.slice(0, 80);
    else if (typeof item === "number" && Number.isFinite(item)) result[key] = Math.max(0, Math.min(100000000, Math.round(item)));
    else if (typeof item === "boolean" || item === null) result[key] = item;
  }
  return result;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const id = cleanText(body.id, 64);
    const visitorId = cleanText(body.visitorId, 64);
    const sessionId = cleanText(body.sessionId, 64);
    const event = cleanText(body.event, 32);
    const path = cleanText(body.path, 240).split(/[?#]/, 1)[0];
    if (!ID_RE.test(id) || !ID_RE.test(visitorId) || !ID_RE.test(sessionId) || !ALLOWED_EVENTS.has(event) || !PAGE_RE.test(path)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    await ensureDatabase();
    const user = await getCurrentUser();
    // Do not mix store-owner/admin work with customer behavior analytics.
    if (user?.role === "admin") return NextResponse.json({ ok: true, skipped: true });

    if (user) {
      // Anonymous browsing on this browser is associated with the customer after sign-in.
      await db
        .update(analyticsEvents)
        .set({ userId: user.id })
        .where(and(eq(analyticsEvents.visitorId, visitorId), isNull(analyticsEvents.userId)));
    }

    const details = cleanDetails(body.details);
    const productId = cleanText(body.productId, 64);
    const searchTerm = event === "search" ? cleanText(body.searchTerm, 120) : "";
    const durationMs = event === "page_time"
      ? Math.max(0, Math.min(30 * 60 * 1000, Math.floor(Number(body.durationMs) || 0)))
      : 0;
    let productName: string | null = null;
    let storedProductId: string | null = null;
    if (productId && ["product_view", "favorite_add", "favorite_remove", "cart_add", "cart_remove", "cart_quantity"].includes(event)) {
      const { products } = await getCatalog();
      const product = products.find((item) => item.id === productId);
      if (product) {
        storedProductId = product.id;
        productName = product.name;
        const variantId = typeof details.variantId === "string" ? details.variantId : undefined;
        if (variantId && product.variants.some((variant) => variant.id === variantId)) {
          details.unitPriceKopecks = priceForVariant(product, variantId);
        } else {
          details.unitPriceKopecks = product.priceKopecks;
        }
      }
    }

    await db.insert(analyticsEvents).values({
      id,
      visitorId,
      sessionId,
      userId: user?.id ?? null,
      event,
      path,
      productId: storedProductId,
      productName,
      searchTerm: searchTerm || null,
      details: JSON.stringify(details),
      durationMs,
    }).onConflictDoNothing();

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("analytics_event", error);
    // Analytics must remain non-blocking and should never disrupt the shop.
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
