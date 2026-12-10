import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { ArrowLeft, ArrowRight, BarChart3, Eye, Heart, Search, ShoppingBag, Timer, UserRound, Users } from "lucide-react";
import { client, db, ensureDatabase } from "@/db";
import { analyticsEvents, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { formatKopecks } from "@/lib/money";
import { getCatalog } from "@/lib/catalog";
import { pageLabel } from "@/lib/analytics-display";
import { LogoutButton } from "@/components/LogoutButton";

export const metadata: Metadata = { title: "Аналитика посетителей", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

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

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ browserPage?: string; userPage?: string }> }) {
  const admin = await getCurrentUser();
  if (!admin) redirect("/login?next=/admin/analytics");
  if (admin.role !== "admin") redirect("/account");
  await ensureDatabase();
  const params = await searchParams;
  const requestedBrowserPage = Number.parseInt(params.browserPage ?? "1", 10);
  const browserPage = Number.isSafeInteger(requestedBrowserPage) && requestedBrowserPage > 0 ? requestedBrowserPage : 1;
  const requestedUserPage = Number.parseInt(params.userPage ?? "1", 10);
  const userPage = Number.isSafeInteger(requestedUserPage) && requestedUserPage > 0 ? requestedUserPage : 1;
  const browserPageSize = 10;
  const userPageSize = 25;

  const [people, events, catalog, accountCounts, visitorCounts, browserRows, topSearches, productSummaries, pageSummaries, analyticsTotals, userStatsRows, orderStatsRows] = await Promise.all([
    db.select({ id: users.id, fullName: users.fullName, email: users.email, phone: users.phone, createdAt: users.createdAt })
      .from(users).where(eq(users.role, "customer")).orderBy(desc(users.createdAt)).limit(userPageSize).offset((userPage - 1) * userPageSize),
    db.select().from(analyticsEvents).orderBy(desc(analyticsEvents.createdAt)).limit(100),
    getCatalog(),
    client.execute("SELECT COUNT(*) AS total, SUM(CASE WHEN created_at >= CAST(strftime('%s','now') AS INTEGER) * 1000 - 30 * 24 * 60 * 60 * 1000 THEN 1 ELSE 0 END) AS recent FROM users WHERE role = 'customer'"),
    client.execute("SELECT COUNT(DISTINCT visitor_id) AS visitors, COUNT(DISTINCT session_id) AS sessions, COUNT(DISTINCT user_id) AS accounts FROM analytics_events WHERE created_at >= CAST(strftime('%s','now') AS INTEGER) * 1000 - 30 * 24 * 60 * 60 * 1000"),
    client.execute({
      sql: `SELECT visitor_id AS visitorId, COUNT(*) AS eventCount, COUNT(DISTINCT session_id) AS sessionCount,
                   COUNT(DISTINCT user_id) AS accountCount, MAX(created_at) AS lastSeen
            FROM analytics_events
            WHERE created_at >= CAST(strftime('%s','now') AS INTEGER) * 1000 - 30 * 24 * 60 * 60 * 1000
            GROUP BY visitor_id
            ORDER BY eventCount DESC, lastSeen DESC
            LIMIT ? OFFSET ?`,
      args: [browserPageSize, (browserPage - 1) * browserPageSize],
    }),
    client.execute(`SELECT search_term AS term, COUNT(*) AS total, COUNT(DISTINCT visitor_id) AS browsers,
                           COUNT(DISTINCT user_id) AS accounts, MAX(created_at) AS latest
                    FROM analytics_events
                    WHERE event = 'search' AND search_term IS NOT NULL AND search_term <> ''
                    GROUP BY search_term
                    ORDER BY total DESC, latest DESC
                    LIMIT 8`),
    client.execute(`SELECT product_id AS id, COALESCE(MAX(product_name), 'Товар') AS name,
                           SUM(CASE WHEN event = 'product_view' THEN 1 ELSE 0 END) AS views,
                           SUM(CASE WHEN event = 'favorite_add' THEN 1 ELSE 0 END) AS favorites,
                           SUM(CASE WHEN event = 'cart_add' THEN 1 ELSE 0 END) AS cartAdds
                    FROM analytics_events
                    WHERE product_id IS NOT NULL AND event IN ('product_view', 'favorite_add', 'cart_add')
                    GROUP BY product_id
                    ORDER BY views + favorites + cartAdds DESC
                    LIMIT 8`),
    client.execute(`SELECT path,
                           SUM(CASE WHEN event = 'page_view' THEN 1 ELSE 0 END) AS views,
                           SUM(CASE WHEN event = 'page_time' THEN duration_ms ELSE 0 END) AS timeMs,
                           SUM(CASE WHEN event = 'page_time' AND duration_ms > 0 THEN 1 ELSE 0 END) AS timedVisits
                    FROM analytics_events
                    GROUP BY path
                    HAVING timedVisits > 0
                    ORDER BY 1.0 * timeMs / timedVisits DESC
                    LIMIT 8`),
    client.execute(`SELECT SUM(CASE WHEN event = 'page_view' THEN 1 ELSE 0 END) AS pageViews,
                           SUM(CASE WHEN event = 'page_time' AND duration_ms > 0 THEN duration_ms ELSE 0 END) AS totalTime,
                           SUM(CASE WHEN event = 'page_time' AND duration_ms > 0 THEN 1 ELSE 0 END) AS timedPages
                    FROM analytics_events`),
    client.execute(`SELECT user_id AS userId, COUNT(*) AS eventCount, MAX(created_at) AS lastSeen
                    FROM analytics_events WHERE user_id IS NOT NULL GROUP BY user_id`),
    client.execute(`SELECT user_id AS userId, COUNT(*) AS orderCount,
                           SUM(CASE WHEN status <> 'cancelled' THEN total ELSE 0 END) AS revenue,
                           SUM(CASE WHEN status <> 'cancelled' THEN 1 ELSE 0 END) AS activeOrders
                    FROM orders GROUP BY user_id`),
  ]);

  const browserIds = browserRows.rows.map((row) => String(row.visitorId ?? "")).filter(Boolean);
  const browserAccounts = new Map<string, { id: string; fullName: string; email: string }[]>();
  if (browserIds.length) {
    const linkedAccounts = await client.execute({
      sql: `SELECT DISTINCT e.visitor_id AS visitorId, u.id, u.full_name AS fullName, u.email
            FROM analytics_events e JOIN users u ON u.id = e.user_id
            WHERE e.created_at >= CAST(strftime('%s','now') AS INTEGER) * 1000 - 30 * 24 * 60 * 60 * 1000
              AND e.visitor_id IN (${browserIds.map(() => "?").join(",")})
            ORDER BY u.full_name`,
      args: browserIds,
    });
    for (const row of linkedAccounts.rows) {
      const visitorId = String(row.visitorId ?? "");
      const account = { id: String(row.id), fullName: String(row.fullName), email: String(row.email) };
      const list = browserAccounts.get(visitorId) ?? [];
      if (!list.some((item) => item.id === account.id)) list.push(account);
      browserAccounts.set(visitorId, list);
    }
  }

  const recentEvents = events;
  const recentUserIds = [...new Set(recentEvents.flatMap((event) => event.userId ? [event.userId] : []))];
  const recentPeople = recentUserIds.length
    ? await db.select({ id: users.id, fullName: users.fullName, email: users.email }).from(users).where(inArray(users.id, recentUserIds))
    : [];
  const personById = new Map([...people, ...recentPeople].map((person) => [person.id, person]));
  const userStatsById = new Map(userStatsRows.rows.map((row) => [String(row.userId), {
    eventCount: Number(row.eventCount ?? 0),
    lastSeen: row.lastSeen ? new Date(Number(row.lastSeen)) : null,
  }]));
  const orderStatsByUser = new Map(orderStatsRows.rows.flatMap((row) => row.userId ? [[String(row.userId), {
    orderCount: Number(row.orderCount ?? 0),
    revenue: Number(row.revenue ?? 0),
  }] as const] : []));
  const placedOrderCount = orderStatsRows.rows.reduce((sum, row) => sum + Number(row.activeOrders ?? 0), 0);
  const orderRevenue = orderStatsRows.rows.reduce((sum, row) => sum + Number(row.revenue ?? 0), 0);

  const sessions30 = Number(visitorCounts.rows[0]?.sessions ?? 0);
  const uniqueVisitors30 = Number(visitorCounts.rows[0]?.visitors ?? 0);
  const activeAccounts30 = Number(visitorCounts.rows[0]?.accounts ?? 0);
  const totalBrowserPages = Math.max(1, Math.ceil(uniqueVisitors30 / browserPageSize));
  const accountCount = Number(accountCounts.rows[0]?.total ?? 0);
  const totalUserPages = Math.max(1, Math.ceil(accountCount / userPageSize));
  const newAccounts30 = Number(accountCounts.rows[0]?.recent ?? 0);
  const searchSummaries = topSearches.rows.map((row) => ({
    term: String(row.term ?? ""),
    count: Number(row.total ?? 0),
    browsers: Number(row.browsers ?? 0),
    accounts: Number(row.accounts ?? 0),
    latest: new Date(Number(row.latest ?? 0)),
  }));
  const totals = analyticsTotals.rows[0];
  const pageViews = Number(totals?.pageViews ?? 0);
  const timedPages = Number(totals?.timedPages ?? 0);
  const averageTime = timedPages ? Number(totals?.totalTime ?? 0) / timedPages : 0;
  const topProducts = productSummaries.rows.map((row) => [String(row.id), {
    name: String(row.name ?? "Товар"),
    views: Number(row.views ?? 0),
    favorites: Number(row.favorites ?? 0),
    cartAdds: Number(row.cartAdds ?? 0),
  }] as const);
  const topPages = pageSummaries.rows.map((row) => [String(row.path ?? "/"), {
    views: Number(row.views ?? 0),
    time: Number(row.timeMs ?? 0),
    visitsTimed: Number(row.timedVisits ?? 0),
  }] as const);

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

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6" aria-label="Сводка">
        {[
          { label: "Аккаунты всего", value: accountCount, note: `${newAccounts30} новых за последние 30 дней`, icon: Users },
          { label: "Аккаунты с активностью · 30 дней", value: activeAccounts30, note: "Аккаунты, вошедшие в систему и выполнившие действие.", icon: Users },
          { label: "Браузеры · 30 дней", value: uniqueVisitors30, note: "Один браузер может быть связан с несколькими аккаунтами.", icon: UserRound },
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

      <section className="card mt-8 p-5 sm:p-6" aria-labelledby="browser-accounts-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="browser-accounts-title" className="flex items-center gap-2 font-display text-xl font-bold text-bone"><UserRound className="h-5 w-5 text-gold" aria-hidden /> Браузеры и связанные аккаунты</h2>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-mute">Аккаунты связываются с браузером после входа в нём. Если с одного браузера входили в три аккаунта, здесь будут все три отдельные ссылки на их аналитику. IP-адрес браузера не сохраняется.</p>
          </div>
          <span className="text-xs text-mute">{uniqueVisitors30} браузеров за 30 дней · показано по 10</span>
        </div>
        {browserRows.rows.length ? <div className="mt-4 space-y-2">
          {browserRows.rows.map((row) => {
            const visitorId = String(row.visitorId ?? "");
            const linkedAccounts = browserAccounts.get(visitorId) ?? [];
            return <article key={visitorId} className="rounded-xl border border-line/70 bg-lift/35 p-3">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div><p className="text-sm font-semibold text-bone">Браузер · {visitorId.slice(0, 8)}…</p><p className="mt-0.5 text-xs text-mute">{Number(row.eventCount ?? 0)} событий · {Number(row.sessionCount ?? 0)} сессий · {Number(row.accountCount ?? 0)} аккаунтов с активностью · последнее действие {dateLabel(new Date(Number(row.lastSeen ?? 0)))}</p></div>
                <Link href={`/admin/analytics/visitor/${visitorId}`} className="btn btn-ghost !min-h-9 shrink-0 !text-[0.58rem]">История браузера <ArrowRight className="h-3.5 w-3.5 text-gold" aria-hidden /></Link>
              </div>
              {linkedAccounts.length ? <div className="mt-3 flex flex-wrap gap-2" aria-label="Аккаунты, использовавшие этот браузер">
                {linkedAccounts.map((account) => <Link key={account.id} href={`/admin/analytics/${account.id}`} className="rounded-full border border-gold/25 bg-gold/10 px-3 py-1.5 text-xs font-semibold text-gold-2 transition hover:bg-gold/20">{account.fullName} · {account.email}</Link>)}
              </div> : <p className="mt-2 text-xs text-mute">Аккаунт к этому браузеру ещё не привязан — визиты пока гостевые.</p>}
            </article>;
          })}
        </div> : <p className="mt-4 text-sm text-mute">За последние 30 дней нет браузеров с записанными действиями.</p>}
        {uniqueVisitors30 > browserPageSize ? <nav className="mt-4 flex items-center justify-between border-t border-line/70 pt-4" aria-label="Страницы браузеров">
          {browserPage > 1 ? <Link href={`/admin/analytics?browserPage=${browserPage - 1}`} className="btn btn-ghost !min-h-9 !text-[0.58rem]">← Назад</Link> : <span />}
          <span className="text-xs text-mute">Страница {browserPage} из {totalBrowserPages}</span>
          {browserPage < totalBrowserPages ? <Link href={`/admin/analytics?browserPage=${browserPage + 1}`} className="btn btn-ghost !min-h-9 !text-[0.58rem]">Ещё браузеры →</Link> : <span />}
        </nav> : null}
      </section>

      <section className="mt-8 grid gap-5 xl:grid-cols-2">
        <article className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-bone"><Heart className="h-5 w-5 text-gold" aria-hidden /> Что выбирают</h2>
          {topProducts.length ? <div className="mt-4 divide-y divide-line/70">
            {topProducts.map(([id, stat]) => <Link key={id} href={`/admin/analytics/product?product=${encodeURIComponent(id)}`} className="flex items-center justify-between gap-4 py-3 text-sm transition hover:text-gold-2">
              <span className="min-w-0 truncate text-bone">{stat.name}</span>
              <span className="shrink-0 text-right text-xs text-mute">просмотры {stat.views} · избранное {stat.favorites} · корзина {stat.cartAdds} · открыть историю →</span>
            </Link>)}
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
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-bone"><Search className="h-5 w-5 text-gold" aria-hidden /> Частые поиски</h2>
          <p className="mt-1 text-xs text-mute">Сводка по всем запросам; подробная история открывается отдельно, постранично.</p>
          {searchSummaries.length ? <div className="mt-4 space-y-2">
            {searchSummaries.map((search) => <Link key={search.term} href={`/admin/analytics/search?term=${encodeURIComponent(search.term)}`} className="block rounded-xl border border-line/70 bg-lift/40 px-3 py-2.5 transition hover:border-gold/40">
              <div className="flex justify-between gap-3"><span className="truncate text-sm font-medium text-bone">«{search.term}»</span><span className="shrink-0 text-xs font-semibold text-gold-2">{search.count} поисков</span></div>
              <p className="mt-1 text-[0.68rem] text-mute">{search.browsers} браузеров · {search.accounts} аккаунтов · последний {dateLabel(search.latest)}</p>
              <span className="mt-1 inline-block text-[0.68rem] font-semibold text-gold-2">Открыть историю запросов →</span>
            </Link>)}
          </div> : <p className="mt-4 text-sm text-mute">Поисковые запросы пока не записаны.</p>}
          <div className="mt-6 border-t border-line pt-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-bone"><ShoppingBag className="h-4 w-4 text-gold" aria-hidden /> Оформленные заказы</h3>
            <p className="mt-2 text-sm text-mute">{placedOrderCount} · сумма {formatKopecks(orderRevenue)}</p>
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
              const userOrders = orderStatsByUser.get(person.id) ?? { orderCount: 0, revenue: 0 };
              const userStats = userStatsById.get(person.id);
              return <article key={person.id} className="flex flex-col justify-between gap-3 rounded-xl border border-line/70 bg-lift/35 p-3 transition hover:border-gold/40 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-bone">{person.fullName}</p><p className="truncate text-xs text-mute">{person.email} · регистрация {dateLabel(person.createdAt)}{userStats?.lastSeen ? ` · активность ${dateLabel(userStats.lastSeen)}` : ""}</p><p className="mt-1 text-xs text-gold-2">{userStats?.eventCount ?? 0} событий · {userOrders.orderCount} заказов · сумма {formatKopecks(userOrders.revenue)}</p></div>
                <Link href={`/admin/analytics/${person.id}`} className="btn btn-ghost !min-h-10 shrink-0 !text-[0.6rem]">Отчёт по пользователю <ArrowRight className="h-3.5 w-3.5 text-gold" aria-hidden /></Link>
              </article>;
            })}
            {totalUserPages > 1 ? <nav className="flex items-center justify-between border-t border-line/70 pt-3" aria-label="Страницы аккаунтов">{userPage > 1 ? <Link href={`/admin/analytics?userPage=${userPage - 1}`} className="text-xs font-semibold text-gold-2">← Новее</Link> : <span />}<span className="text-xs text-mute">Страница {userPage} из {totalUserPages}</span>{userPage < totalUserPages ? <Link href={`/admin/analytics?userPage=${userPage + 1}`} className="text-xs font-semibold text-gold-2">Старее →</Link> : <span />}</nav> : null}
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
