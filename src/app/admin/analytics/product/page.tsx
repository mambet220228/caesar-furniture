import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { ArrowLeft, ArrowRight, ShoppingBag, UserRound } from "lucide-react";
import { client, db, ensureDatabase } from "@/db";
import { analyticsEvents, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { pageLabel } from "@/lib/analytics-display";
import { formatKopecks } from "@/lib/money";

export const metadata: Metadata = { title: "История интереса к товару", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const PRODUCT_EVENTS = ["product_view", "favorite_add", "favorite_remove", "cart_add", "cart_remove", "cart_quantity"] as const;
const EVENT_LABELS: Record<string, string> = {
  product_view: "Просмотр товара", favorite_add: "Добавил в избранное", favorite_remove: "Убрал из избранного",
  cart_add: "Добавил в корзину", cart_remove: "Убрал из корзины", cart_quantity: "Изменил количество",
};
function dateLabel(value: Date) { return `${new Date(value).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Moscow" })} МСК`; }
function parseDetails(raw: string): Record<string, unknown> { try { return JSON.parse(raw) as Record<string, unknown>; } catch { return {}; } }

export default async function ProductActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; page?: string }>;
}) {
  const admin = await getCurrentUser();
  if (!admin) redirect("/login?next=/admin/analytics");
  if (admin.role !== "admin") redirect("/account");
  await ensureDatabase();
  const params = await searchParams;
  const productId = typeof params.product === "string" ? params.product.slice(0, 64) : "";
  if (!productId) notFound();
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const pageSize = 50;
  const [catalog, aggregate, events] = await Promise.all([
    getCatalog(),
    client.execute({
      sql: `SELECT COUNT(*) AS total,
                   SUM(CASE WHEN event = 'product_view' THEN 1 ELSE 0 END) AS views,
                   SUM(CASE WHEN event = 'favorite_add' THEN 1 ELSE 0 END) AS favorites,
                   SUM(CASE WHEN event = 'cart_add' THEN 1 ELSE 0 END) AS cartAdds,
                   COUNT(DISTINCT visitor_id) AS browsers,
                   COUNT(DISTINCT user_id) AS accounts
            FROM analytics_events WHERE product_id = ?`,
      args: [productId],
    }),
    db.select().from(analyticsEvents).where(and(eq(analyticsEvents.productId, productId), inArray(analyticsEvents.event, [...PRODUCT_EVENTS]))).orderBy(desc(analyticsEvents.createdAt)).limit(pageSize).offset((page - 1) * pageSize),
  ]);
  const product = catalog.products.find((item) => item.id === productId);
  if (!product) notFound();
  const row = aggregate.rows[0];
  const total = Number(row?.total ?? 0);
  if (!total) notFound();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const userIds = [...new Set(events.flatMap((event) => event.userId ? [event.userId] : []))];
  const people = userIds.length ? await db.select({ id: users.id, fullName: users.fullName, email: users.email }).from(users).where(inArray(users.id, userIds)) : [];
  const peopleById = new Map(people.map((person) => [person.id, person]));

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Link href="/admin/analytics" className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:text-gold-2"><ArrowLeft className="h-4 w-4" aria-hidden /> К общей аналитике</Link>
      <p className="eyebrow mb-2 mt-5">ДЕТАЛЬНЫЙ ОТЧЁТ · ТОВАР</p>
      <h1 className="h-display text-3xl">{product.name}</h1>
      <p className="mt-2 max-w-3xl text-sm text-mute">{total} действий · {Number(row?.views ?? 0)} просмотров · {Number(row?.favorites ?? 0)} добавлений в избранное · {Number(row?.cartAdds ?? 0)} добавлений в корзину · {Number(row?.browsers ?? 0)} браузеров · {Number(row?.accounts ?? 0)} аккаунтов. История показана постранично, время — московское.</p>

      <section className="mt-7" aria-labelledby="product-events-title">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><h2 id="product-events-title" className="flex items-center gap-2 font-display text-2xl font-bold text-bone"><ShoppingBag className="h-5 w-5 text-gold" aria-hidden /> Кто и когда интересовался</h2><span className="text-xs text-mute">{events.length} из {total} · по 50 · {page} / {totalPages}</span></div>
        <div className="space-y-2">{events.map((event) => {
          const person = event.userId ? peopleById.get(event.userId) : null;
          const details = parseDetails(event.details);
          const href = person ? `/admin/analytics/${person.id}` : `/admin/analytics/visitor/${event.visitorId}`;
          return <article key={event.id} className="card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0"><p className="text-sm font-semibold text-bone">{EVENT_LABELS[event.event] ?? event.event} · {dateLabel(event.createdAt)}</p><p className="mt-1 text-xs text-mute">Страница: {pageLabel(event.path, catalog.categories, catalog.products)} · браузер {event.visitorId.slice(0, 8)}…</p>{typeof details.quantity === "number" && typeof details.unitPriceKopecks === "number" ? <p className="mt-1 text-xs text-gold-2">{details.quantity} шт. · {formatKopecks(details.unitPriceKopecks)} за шт.</p> : null}</div>
            <Link href={href} className="flex shrink-0 items-center gap-2 text-xs font-semibold text-gold-2 hover:text-gold"><UserRound className="h-4 w-4" aria-hidden />{person ? `${person.fullName} · аккаунт` : "Гость · браузер"}<ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>
          </article>;
        })}</div>
        {totalPages > 1 ? <nav className="mt-5 flex items-center justify-between" aria-label="Страницы истории товара">{page > 1 ? <Link href={`/admin/analytics/product?product=${encodeURIComponent(productId)}&page=${page - 1}`} className="btn btn-ghost !min-h-10 !text-[0.62rem]"><ArrowLeft className="h-4 w-4" aria-hidden /> Новее</Link> : <span />}<span className="text-xs text-mute">Страница {page} из {totalPages}</span>{page < totalPages ? <Link href={`/admin/analytics/product?product=${encodeURIComponent(productId)}&page=${page + 1}`} className="btn btn-ghost !min-h-10 !text-[0.62rem]">Старее <ArrowRight className="h-4 w-4" aria-hidden /></Link> : <span />}</nav> : null}
      </section>
    </div>
  );
}
