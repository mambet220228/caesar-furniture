import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, ArrowRight, Heart, PackageCheck, ShoppingBag, Timer, UserRound } from "lucide-react";
import { client, db, ensureDatabase } from "@/db";
import { analyticsEvents, orders, users, userProfileChanges } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { formatKopecks } from "@/lib/money";
import { getCatalog } from "@/lib/catalog";
import { pageLabel } from "@/lib/analytics-display";
import { ProfileEditor } from "@/components/ProfileEditor";
import { ProfileChangeLog } from "@/components/ProfileChangeLog";

export const metadata: Metadata = { title: "История покупателя", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type EventRow = typeof analyticsEvents.$inferSelect;
const LABELS: Record<string, string> = {
  page_view: "Открыл страницу", page_time: "Время на странице", product_view: "Просмотр товара",
  favorite_add: "Добавил в избранное", favorite_remove: "Убрал из избранного",
  cart_add: "Добавил в корзину", cart_remove: "Убрал из корзины", cart_quantity: "Изменил количество",
  search: "Поиск", catalog_filter: "Фильтры каталога", checkout_start: "Начал оформление",
  registration: "Регистрация", login: "Вход", order_placed: "Оформил заказ",
};
function parseDetails(raw: string): Record<string, unknown> {
  try { return JSON.parse(raw) as Record<string, unknown>; } catch { return {}; }
}
function dateLabel(value: Date) {
  return `${new Date(value).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Moscow" })} МСК`;
}
function timeLabel(ms: number) {
  const seconds = Math.round(ms / 1000);
  return seconds < 60 ? `${seconds} сек.` : `${Math.floor(seconds / 60)} мин ${seconds % 60} сек.`;
}

export default async function CustomerActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ eventsPage?: string; ordersPage?: string }>;
}) {
  const admin = await getCurrentUser();
  if (!admin) redirect("/login?next=/admin/analytics");
  if (admin.role !== "admin") redirect("/account");
  await ensureDatabase();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const requestedEventsPage = Number.parseInt(query.eventsPage ?? "1", 10);
  const eventsPage = Number.isSafeInteger(requestedEventsPage) && requestedEventsPage > 0 ? requestedEventsPage : 1;
  const requestedOrdersPage = Number.parseInt(query.ordersPage ?? "1", 10);
  const ordersPage = Number.isSafeInteger(requestedOrdersPage) && requestedOrdersPage > 0 ? requestedOrdersPage : 1;
  const eventsPageSize = 50;
  const ordersPageSize = 20;
  const [customer] = await db.select({ id: users.id, fullName: users.fullName, email: users.email, phone: users.phone, city: users.city, address: users.address, createdAt: users.createdAt })
    .from(users).where(eq(users.id, id)).limit(1);
  if (!customer || customer.id === admin.id) notFound();

  const [events, customerOrders, profileChanges, catalog, activityTotalsResult, pageSummaryResult, orderTotalsResult] = await Promise.all([
    db.select().from(analyticsEvents).where(eq(analyticsEvents.userId, id)).orderBy(desc(analyticsEvents.createdAt)).limit(eventsPageSize).offset((eventsPage - 1) * eventsPageSize),
    db.select().from(orders).where(eq(orders.userId, id)).orderBy(desc(orders.createdAt)).limit(ordersPageSize).offset((ordersPage - 1) * ordersPageSize),
    db.select().from(userProfileChanges).where(eq(userProfileChanges.userId, id)).orderBy(desc(userProfileChanges.createdAt)).limit(50),
    getCatalog(),
    client.execute({
      sql: `SELECT COUNT(*) AS total, COUNT(DISTINCT visitor_id) AS browsers, COUNT(DISTINCT session_id) AS sessions,
                   SUM(CASE WHEN event = 'product_view' THEN 1 ELSE 0 END) AS views,
                   SUM(CASE WHEN event = 'favorite_add' THEN 1 ELSE 0 END) AS favorites,
                   SUM(CASE WHEN event = 'page_time' AND duration_ms > 0 THEN duration_ms ELSE 0 END) AS activeTime
            FROM analytics_events WHERE user_id = ?`,
      args: [id],
    }),
    client.execute({
      sql: `SELECT path,
                   SUM(CASE WHEN event = 'page_view' THEN 1 ELSE 0 END) AS views,
                   SUM(CASE WHEN event = 'page_time' AND duration_ms > 0 THEN duration_ms ELSE 0 END) AS timeMs,
                   SUM(CASE WHEN event = 'page_time' AND duration_ms > 0 THEN 1 ELSE 0 END) AS timedVisits
            FROM analytics_events WHERE user_id = ?
            GROUP BY path HAVING views > 0 OR timedVisits > 0
            ORDER BY timeMs DESC LIMIT 8`,
      args: [id],
    }),
    client.execute({
      sql: `SELECT COUNT(*) AS total,
                   SUM(CASE WHEN status <> 'cancelled' THEN total ELSE 0 END) AS revenue
            FROM orders WHERE user_id = ?`,
      args: [id],
    }),
  ]);
  const activityTotals = activityTotalsResult.rows[0];
  const orderTotals = orderTotalsResult.rows[0];
  const totalEvents = Number(activityTotals?.total ?? 0);
  const totalOrders = Number(orderTotals?.total ?? 0);
  const totalEventPages = Math.max(1, Math.ceil(totalEvents / eventsPageSize));
  const totalOrderPages = Math.max(1, Math.ceil(totalOrders / ordersPageSize));
  const views = Number(activityTotals?.views ?? 0);
  const favorites = Number(activityTotals?.favorites ?? 0);
  const seconds = Number(activityTotals?.activeTime ?? 0);
  const paidTotal = Number(orderTotals?.revenue ?? 0);
  const mostVisitedPages = pageSummaryResult.rows.map((row) => [String(row.path ?? "/"), {
    views: Number(row.views ?? 0),
    timeMs: Number(row.timeMs ?? 0),
    timedVisits: Number(row.timedVisits ?? 0),
  }] as const);

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Link href="/admin/analytics" className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:text-gold-2"><ArrowLeft className="h-4 w-4" aria-hidden /> К аналитике</Link>
      <p className="eyebrow mb-2 mt-5">ИСТОРИЯ АККАУНТА</p>
      <h1 className="h-display text-3xl">{customer.fullName}</h1>
      <p className="mt-2 text-sm text-mute">{customer.email} · {customer.phone} · регистрация {dateLabel(customer.createdAt)}</p>
      <p className="mt-1 text-xs text-mute">Адрес доставки: {[customer.city, customer.address].filter(Boolean).join(", ") || "не указан"}</p>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <section className="card p-5" aria-label="Редактирование данных покупателя">
          <h2 className="font-display text-lg font-bold text-bone">Контактные данные</h2>
          <p className="mt-1 text-xs text-mute">Любое изменение потребует подтверждения и будет записано с прежним и новым значением.</p>
          <ProfileEditor
            key={`${customer.fullName}|${customer.phone}|${customer.email}|${customer.city}|${customer.address}`}
            mode="admin"
            endpoint={`/api/admin/users/${customer.id}`}
            initial={{ fullName: customer.fullName, phone: customer.phone, email: customer.email, city: customer.city, address: customer.address }}
          />
        </section>
        <section className="card p-5" aria-label="Журнал изменений профиля">
          <ProfileChangeLog changes={profileChanges} />
        </section>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
        {[
          { label: "События аккаунта", value: totalEvents, icon: PackageCheck },
          { label: "Браузеры", value: Number(activityTotals?.browsers ?? 0), icon: UserRound },
          { label: "Сессии", value: Number(activityTotals?.sessions ?? 0), icon: UserRound },
          { label: "Просмотры товаров", value: views, icon: ShoppingBag },
          { label: "Добавления в избранное", value: favorites, icon: Heart },
          { label: "Активное время", value: timeLabel(seconds), icon: Timer },
          { label: "Заказы · сумма без отмен", value: `${totalOrders} · ${formatKopecks(paidTotal)}`, icon: ShoppingBag },
        ].map((stat) => <article key={stat.label} className="card p-5"><p className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-mute">{stat.label}<stat.icon className="h-4 w-4 text-gold" aria-hidden /></p><p className="mt-3 font-display text-xl font-bold text-bone">{stat.value}</p></article>)}
      </div>

      <section className="mt-8" aria-labelledby="customer-pages-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="customer-pages-title" className="font-display text-2xl font-bold text-bone">Страницы и время пользователя</h2>
          <span className="text-xs text-mute">агрегировано по всей истории аккаунта</span>
        </div>
        {mostVisitedPages.length ? (
          <div className="card mt-4 divide-y divide-line/70 px-4">
            {mostVisitedPages.map(([path, stat]) => {
              const average = stat.timedVisits ? stat.timeMs / stat.timedVisits : 0;
              return <div key={path} className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                <p className="min-w-0 text-sm font-medium text-bone" title={pageLabel(path, catalog.categories, catalog.products)}>{pageLabel(path, catalog.categories, catalog.products)}</p>
                <p className="shrink-0 text-xs text-mute">{stat.views} просмотров · всего {stat.timeMs ? timeLabel(stat.timeMs) : "время не зафиксировано"}{stat.timedVisits ? ` · в среднем ${timeLabel(average)}` : ""}</p>
              </div>;
            })}
          </div>
        ) : <p className="card mt-4 p-5 text-sm text-mute">Просмотры страниц появятся после переходов пользователя по сайту.</p>}
      </section>

      <section className="mt-8" aria-labelledby="orders-title">
        <div className="flex flex-wrap items-end justify-between gap-2"><h2 id="orders-title" className="font-display text-2xl font-bold text-bone">Оформленные заказы</h2><span className="text-xs text-mute">{customerOrders.length} из {totalOrders} · по 20 на страницу</span></div>
        {customerOrders.length ? <div className="mt-4 space-y-3">{customerOrders.map((order) => <article key={order.id} className="card flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center"><div><p className="font-mono text-sm font-bold text-gold-2">{order.orderNumber}</p><p className="mt-1 text-xs text-mute">{dateLabel(order.createdAt)} · {order.status}</p></div><p className="font-display text-xl font-bold text-bone">{formatKopecks(order.total)}</p></article>)}</div> : <p className="card mt-4 p-5 text-sm text-mute">Заказов, оформленных из этого аккаунта, пока нет.</p>}
        {totalOrderPages > 1 ? <nav className="mt-4 flex items-center justify-between" aria-label="Страницы заказов пользователя">{ordersPage > 1 ? <Link href={`/admin/analytics/${id}?ordersPage=${ordersPage - 1}`} className="btn btn-ghost !min-h-10 !text-[0.62rem]"><ArrowLeft className="h-4 w-4" aria-hidden /> Новее</Link> : <span />}<span className="text-xs text-mute">Страница {ordersPage} из {totalOrderPages}</span>{ordersPage < totalOrderPages ? <Link href={`/admin/analytics/${id}?ordersPage=${ordersPage + 1}`} className="btn btn-ghost !min-h-10 !text-[0.62rem]">Старее <ArrowRight className="h-4 w-4" aria-hidden /></Link> : <span />}</nav> : null}
        <p className="mt-2 text-xs text-mute">Сумма в сводке не включает отменённые заказы. В демо оплата не списывается.</p>
      </section>

      <section className="mt-8" aria-labelledby="timeline-title">
        <div className="flex flex-wrap items-end justify-between gap-2"><h2 id="timeline-title" className="font-display text-2xl font-bold text-bone">Хронология действий</h2><span className="text-xs text-mute">Показано {events.length} из {totalEvents} · по 50 на страницу · {eventsPage} / {totalEventPages}</span></div>
        {events.length ? <div className="mt-4 space-y-2">{events.map((event: EventRow) => {
          const details = parseDetails(event.details);
          const product = event.productName ? ` · ${event.productName}` : "";
          const search = event.searchTerm ? ` · «${event.searchTerm}»` : "";
          const orderItems = Array.isArray(details.items) ? details.items as Array<{ name?: string; qty?: number; sum?: number }> : [];
          return <article key={event.id} className="card p-4"><div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start"><p className="text-sm font-semibold text-bone">{LABELS[event.event] ?? event.event}{product}{search}</p><time className="shrink-0 text-xs text-mute">{dateLabel(event.createdAt)}</time></div><p className="mt-1 text-xs text-mute">Страница: {pageLabel(event.path, catalog.categories, catalog.products)}{event.durationMs ? ` · ${timeLabel(event.durationMs)} активного времени` : ""}</p>{["cart_add", "cart_quantity"].includes(event.event) && typeof details.quantity === "number" && typeof details.unitPriceKopecks === "number" ? <p className="mt-2 text-xs text-gold-2">{details.quantity} шт. · {formatKopecks(details.unitPriceKopecks)} за шт. · {formatKopecks(details.quantity * details.unitPriceKopecks)}</p> : null}{event.event === "order_placed" ? <div className="mt-3 rounded-xl border border-gold/20 bg-gold/5 p-3 text-xs text-gold-2"><p>Заказ {String(details.orderNumber ?? "")} · {typeof details.totalKopecks === "number" ? formatKopecks(details.totalKopecks) : ""}</p>{orderItems.map((item, index) => <p key={`${item.name}-${index}`} className="mt-1 text-bone/80">{item.name} × {item.qty ?? 1}{typeof item.sum === "number" ? ` · ${formatKopecks(item.sum)}` : ""}</p>)}</div> : null}</article>;
        })}</div> : totalEvents ? <p className="card mt-4 p-5 text-sm text-mute">На этой странице событий нет. Вернитесь к более новым записям.</p> : <p className="card mt-4 p-8 text-center text-sm text-mute">Пока нет действий. После просмотра витрины, поиска или добавления товара они появятся здесь.</p>}
        {totalEventPages > 1 ? <nav className="mt-5 flex items-center justify-between" aria-label="Страницы хронологии пользователя">{eventsPage > 1 ? <Link href={`/admin/analytics/${id}?eventsPage=${eventsPage - 1}`} className="btn btn-ghost !min-h-10 !text-[0.62rem]"><ArrowLeft className="h-4 w-4" aria-hidden /> Новее</Link> : <span />}<span className="text-xs text-mute">Страница {eventsPage} из {totalEventPages}</span>{eventsPage < totalEventPages ? <Link href={`/admin/analytics/${id}?eventsPage=${eventsPage + 1}`} className="btn btn-ghost !min-h-10 !text-[0.62rem]">Старее <ArrowRight className="h-4 w-4" aria-hidden /></Link> : <span />}</nav> : null}
      </section>
    </div>
  );
}
