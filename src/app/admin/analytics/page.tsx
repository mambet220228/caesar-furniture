import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, ArrowRight, BarChart3, Eye, Heart, Search, ShoppingBag, Timer, UserRound, Users } from "lucide-react";
import { client, db, ensureDatabase } from "@/db";
import { analyticsEvents, orders, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { formatKopecks } from "@/lib/money";
import { getCatalog } from "@/lib/catalog";
import { pageLabel } from "@/lib/analytics-display";
import { LogoutButton } from "@/components/LogoutButton";

export const metadata: Metadata = { title: "Аналитика посетителей", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type EventRow = typeof analyticsEvents.$inferSelect;

const EVENT_LABELS: Record<string, string> = {
  page_view: "Открыл страницу",
  page_time: "Провёл на странице",
  product_view: "Открыл товар",
  favorite_add: "Добавил в избранное",
  favorite_remove: "Убрал из избранного",
  cart_add: "Добавил в корзину",
  cart_remove: "Убрал из корзины",
  cart_quantity: "Изменил количество",
  search: "Искал в каталоге",
  catalog_filter: "Изменил фильтры",
  checkout_start: "Начал оформление",
  registration: "Зарегистрировался",
  login: "Вошёл в аккаунт",
  order_placed: "Оформил заказ",
};

function parseDetails(raw: string) {
  try { return JSON.parse(raw) as Record<string, unknown>; } catch { return {}; }
}
function dateLabel(value: Date) {
  return `${new Date(value).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Moscow" })} МСК`;
}
function secondsLabel(ms: number) {
  const seconds = Math.round(ms / 1000);
  return seconds < 60 ? `${seconds} сек.` : `${Math.floor(seconds / 60)} мин ${seconds % 60} сек.`;
}

export default async function AnalyticsPage() {
  const admin = await getCurrentUser();
  if (!admin) redirect("/login?next=/admin/analytics");
  if (admin.role !== "admin") redirect("/account");
  await ensureDatabase();

  const [people, events, orderRows, catalog, accountCounts, visitorCounts] = await Promise.all([
    db.select({ id: users.id, fullName: users.fullName, email: users.email, phone: users.phone, createdAt: users.createdAt })
      .from(users).where(eq(users.role, "customer")).orderBy(desc(users.createdAt)),
    db.select().from(analyticsEvents).orderBy(desc(analyticsEvents.createdAt)).limit(10000),
    db.select({ id: orders.id, userId: orders.userId, total: orders.total, status: orders.status, createdAt: orders.createdAt })
      .from(orders).orderBy(desc(orders.createdAt)).limit(5000),
    getCatalog(),
    client.execute("SELECT COUNT(*) AS total, SUM(CASE WHEN created_at >= CAST(strftime('%s','now') AS INTEGER) * 1000 - 30 * 24 * 60 * 60 * 1000 THEN 1 ELSE 0 END) AS recent FROM users WHERE role = 'customer'"),
    client.execute("SELECT COUNT(DISTINCT visitor_id) AS visitors, COUNT(DISTINCT session_id) AS sessions FROM analytics_events WHERE created_at >= CAST(strftime('%s','now') AS INTEGER) * 1000 - 30 * 24 * 60 * 60 * 1000"),
  ]);

  const personById = new Map(people.map((person) => [person.id, person]));
  const eventsByUser = new Map<string, EventRow[]>();
  const lastSeenByUser = new Map<string, Date>();
  for (const event of events) {
    if (!event.userId) continue;
    const list = eventsByUser.get(event.userId) ?? [];
    list.push(event);
    eventsByUser.set(event.userId, list);
    if (!lastSeenByUser.has(event.userId)) lastSeenByUser.set(event.userId, event.createdAt);
  }
  const ordersByUser = new Map<string, typeof orderRows>();
  for (const order of orderRows) {
    if (!order.userId) continue;
    const list = ordersByUser.get(order.userId) ?? [];
    list.push(order);
    ordersByUser.set(order.userId, list);
  }

  const sessions30 = Number(visitorCounts.rows[0]?.sessions ?? 0);
  const uniqueVisitors30 = Number(visitorCounts.rows[0]?.visitors ?? 0);
  const accountCount = Number(accountCounts.rows[0]?.total ?? 0);
  const newAccounts30 = Number(accountCounts.rows[0]?.recent ?? 0);
  const pageViews = events.filter((event) => event.event === "page_view").length;
  const pageTimes = events.filter((event) => event.event === "page_time" && event.durationMs > 0);
  const averageTime = pageTimes.length ? pageTimes.reduce((sum, event) => sum + event.durationMs, 0) / pageTimes.length : 0;
  const favorites = events.filter((event) => event.event === "favorite_add");
  const cartAdds = events.filter((event) => event.event === "cart_add");
  const productViews = events.filter((event) => event.event === "product_view");
  const placedOrders = orderRows.filter((order) => order.status !== "cancelled");
  const orderRevenue = placedOrders.reduce((sum, order) => sum + order.total, 0);

  const productCounts = new Map<string, { name: string; views: number; favorites: number; cartAdds: number }>();
  for (const event of [...productViews, ...favorites, ...cartAdds]) {
    if (!event.productId) continue;
    const row = productCounts.get(event.productId) ?? { name: event.productName ?? "Товар", views: 0, favorites: 0, cartAdds: 0 };
    if (event.event === "product_view") row.views += 1;
    if (event.event === "favorite_add") row.favorites += 1;
    if (event.event === "cart_add") row.cartAdds += 1;
    productCounts.set(event.productId, row);
  }
  const topProducts = [...productCounts.entries()].sort((a, b) => b[1].views + b[1].favorites + b[1].cartAdds - a[1].views - a[1].favorites - a[1].cartAdds).slice(0, 8);

  const pageStats = new Map<string, { views: number; time: number; visitsTimed: number }>();
  for (const event of events) {
    const row = pageStats.get(event.path) ?? { views: 0, time: 0, visitsTimed: 0 };
    if (event.event === "page_view") row.views += 1;
    if (event.event === "page_time") { row.time += event.durationMs; row.visitsTimed += 1; }
    pageStats.set(event.path, row);
  }
  const topPages = [...pageStats.entries()]
    .filter(([, stat]) => stat.visitsTimed > 0)
    .sort((a, b) => b[1].time / b[1].visitsTimed - a[1].time / a[1].visitsTimed)
    .slice(0, 8);

  const searchCounts = new Map<string, number>();
  for (const event of events) {
    if (event.event !== "search" || !event.searchTerm) continue;
    const term = event.searchTerm.trim();
    if (term) searchCounts.set(term, (searchCounts.get(term) ?? 0) + 1);
  }
  const topSearches = [...searchCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const recentEvents = events.slice(0, 100);

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Link href="/admin" className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:text-gold-2">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Назад в панель
      </Link>
      <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow mb-2">CAESAR ADMIN · SQLITE</p>
          <h1 className="h-display text-3xl">Посетители и поведение</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-mute">
            Учебная first-party аналитика: данные хранятся только в SQLite этой версии сайта. IP-адреса и отпечатки устройств не записываются; действия владельца в админке исключены. Время показано по Москве (МСК).
          </p>
        </div>
        <LogoutButton />
      </div>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Разделы админ-панели">
        <Link href="/admin" className="btn btn-ghost !min-h-10 !text-[0.62rem]">Заказы</Link>
        <Link href="/admin/products" className="btn btn-ghost !min-h-10 !text-[0.62rem]">Товары и склад</Link>
        <Link href="/admin/analytics" className="btn btn-gold !min-h-10 !text-[0.62rem]">Аналитика</Link>
      </nav>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Сводка">
        {[
          { label: "Аккаунты всего", value: accountCount, note: `${newAccounts30} регистраций за последние 30 дней`, icon: Users },
          { label: "Браузеры · 30 дней", value: uniqueVisitors30, note: "Один браузер считается одним посетителем, даже если в нём несколько аккаунтов.", icon: UserRound },
          { label: "Сессии · 30 дней", value: sessions30, note: "Отдельные визиты в браузере.", icon: BarChart3 },
          { label: "Просмотры страниц", value: pageViews, note: "За весь период хранения событий.", icon: Eye },
          { label: "Среднее время", value: secondsLabel(averageTime), note: "Активное время на странице.", icon: Timer },
        ].map((stat) => (
          <article key={stat.label} className="card p-5">
            <div className="flex items-center justify-between gap-3 text-xs font-semibold uppercase tracking-[0.12em] text-mute">
              {stat.label}<stat.icon className="h-4 w-4 text-gold" aria-hidden />
            </div>
            <p className="mt-3 font-display text-2xl font-bold text-bone">{stat.value}</p>
            <p className="mt-1 text-[0.68rem] leading-relaxed text-mute">{stat.note}</p>
          </article>
        ))}
      </section>

      <section className="mt-8 grid gap-5 xl:grid-cols-2">
        <article className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-bone"><Heart className="h-5 w-5 text-gold" aria-hidden /> Что выбирают</h2>
          {topProducts.length ? <div className="mt-4 divide-y divide-line/70">
            {topProducts.map(([id, stat]) => <div key={id} className="flex items-center justify-between gap-4 py-3 text-sm">
              <span className="min-w-0 truncate text-bone">{stat.name}</span>
              <span className="shrink-0 text-right text-xs text-mute">просмотры {stat.views} · избранное {stat.favorites} · корзина {stat.cartAdds}</span>
            </div>)}
          </div> : <p className="mt-4 text-sm text-mute">События появятся после просмотра товаров.</p>}
        </article>
        <article className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-bone"><Timer className="h-5 w-5 text-gold" aria-hidden /> Где задерживаются</h2>
          {topPages.length ? <div className="mt-4 divide-y divide-line/70">
            {topPages.map(([path, stat]) => {
              const title = pageLabel(path, catalog.categories, catalog.products);
              return <div key={path} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="min-w-0 truncate text-bone" title={title}>{title}</span>
                <span className="shrink-0 text-right text-xs text-mute">{stat.views} просмотров · в среднем {secondsLabel(stat.visitsTimed ? stat.time / stat.visitsTimed : 0)}</span>
              </div>;
            })}
          </div> : <p className="mt-4 text-sm text-mute">Время появится после переходов по сайту.</p>}
        </article>
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
        <article className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-bone"><Search className="h-5 w-5 text-gold" aria-hidden /> Поиски</h2>
          {topSearches.length ? <div className="mt-4 space-y-2">
            {topSearches.map(([term, count]) => <div key={term} className="flex justify-between gap-3 rounded-xl bg-lift/60 px-3 py-2 text-sm"><span className="truncate">{term}</span><span className="text-gold-2">{count}</span></div>)}
          </div> : <p className="mt-4 text-sm text-mute">Поисковые запросы пока не записаны.</p>}
          <div className="mt-6 border-t border-line pt-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-bone"><ShoppingBag className="h-4 w-4 text-gold" aria-hidden /> Оформленные заказы</h3>
            <p className="mt-2 text-sm text-mute">{placedOrders.length} · сумма {formatKopecks(orderRevenue)}</p>
            <p className="mt-1 text-xs text-mute">В демо оплата не списывается; это сумма оформленных заказов.</p>
          </div>
        </article>

        <article className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-bone"><Users className="h-5 w-5 text-gold" aria-hidden /> Зарегистрированные</h2>
            <span className="text-xs text-mute">Показано {people.length} из {accountCount} аккаунтов</span>
          </div>
          {people.length ? <div className="mt-4 space-y-2">
            {people.map((person) => {
              const userOrders = ordersByUser.get(person.id) ?? [];
              const value = userOrders.filter((order) => order.status !== "cancelled").reduce((sum, order) => sum + order.total, 0);
              return <article key={person.id} className="flex flex-col justify-between gap-3 rounded-xl border border-line/70 bg-lift/35 p-3 transition hover:border-gold/40 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-bone">{person.fullName}</p><p className="truncate text-xs text-mute">{person.email} · регистрация {dateLabel(person.createdAt)}{lastSeenByUser.has(person.id) ? ` · активность ${dateLabel(lastSeenByUser.get(person.id)!)}` : ""}</p><p className="mt-1 text-xs text-gold-2">{eventsByUser.get(person.id)?.length ?? 0} событий · {userOrders.length} заказов · сумма {formatKopecks(value)}</p></div>
                <Link href={`/admin/analytics/${person.id}`} className="btn btn-ghost !min-h-10 shrink-0 !text-[0.6rem]">Отчёт по пользователю <ArrowRight className="h-3.5 w-3.5 text-gold" aria-hidden /></Link>
              </article>;
            })}
          </div> : <p className="mt-4 text-sm text-mute">Пользователи появятся после регистрации.</p>}
        </article>
      </section>

      <section className="mt-8" aria-labelledby="recent-events-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="recent-events-title" className="font-display text-2xl font-bold text-bone">Последние действия</h2>
          <span className="text-xs text-mute">последние 100 записей</span>
        </div>
        {recentEvents.length ? <div className="space-y-2">
          {recentEvents.map((event) => {
            const person = event.userId ? personById.get(event.userId) : null;
            const detail = parseDetails(event.details);
            const subject = event.productName || (event.event === "search" ? `«${event.searchTerm}»` : pageLabel(event.path, catalog.categories, catalog.products));
            const href = person ? `/admin/analytics/${person.id}` : `/admin/analytics/visitor/${event.visitorId}`;
            return <article key={event.id} className="card flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-bone">{EVENT_LABELS[event.event] ?? event.event}{subject ? ` · ${subject}` : ""}</p>
                <p className="mt-1 text-xs text-mute">{dateLabel(event.createdAt)} · Страница: {pageLabel(event.path, catalog.categories, catalog.products)}{event.durationMs ? ` · ${secondsLabel(event.durationMs)}` : ""}</p>
                {event.event === "order_placed" && typeof detail.totalKopecks === "number" ? <p className="mt-1 text-xs text-gold-2">Заказ {String(detail.orderNumber ?? "")} · {formatKopecks(detail.totalKopecks)}</p> : null}
                {["cart_add", "cart_quantity"].includes(event.event) && typeof detail.quantity === "number" && typeof detail.unitPriceKopecks === "number" ? <p className="mt-1 text-xs text-gold-2">{detail.quantity} шт. · {formatKopecks(detail.unitPriceKopecks)} за шт. · {formatKopecks(detail.quantity * detail.unitPriceKopecks)}</p> : null}
              </div>
              <Link href={href} className="shrink-0 text-xs font-semibold text-gold-2 hover:text-gold">{person?.fullName ?? "Гость · открыть историю"}</Link>
            </article>;
          })}
        </div> : <div className="card p-8 text-center text-sm text-mute">Событий пока нет. Открой каталог, просмотри товар, добавь его в избранное или корзину, затем вернись сюда.</div>}
      </section>
    </div>
  );
}
