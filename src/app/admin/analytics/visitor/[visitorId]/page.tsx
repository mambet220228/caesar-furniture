import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { ArrowLeft, ArrowRight, UserRound } from "lucide-react";
import { client, db, ensureDatabase } from "@/db";
import { analyticsEvents, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { formatKopecks } from "@/lib/money";
import { getCatalog } from "@/lib/catalog";
import { pageLabel } from "@/lib/analytics-display";

export const metadata: Metadata = { title: "История браузера", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const LABELS: Record<string, string> = {
  page_view: "Открыл страницу", page_time: "Время на странице", product_view: "Просмотр товара",
  favorite_add: "Добавил в избранное", favorite_remove: "Убрал из избранного", cart_add: "Добавил в корзину",
  cart_remove: "Убрал из корзины", cart_quantity: "Изменил количество", search: "Поиск",
  catalog_filter: "Фильтры каталога", checkout_start: "Начал оформление", registration: "Регистрация",
  login: "Вход", order_placed: "Оформил заказ",
};
function parseDetails(raw: string): Record<string, unknown> { try { return JSON.parse(raw) as Record<string, unknown>; } catch { return {}; } }
function dateLabel(value: Date) { return `${new Date(value).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Moscow" })} МСК`; }
function timeLabel(ms: number) { const s = Math.round(ms / 1000); return s < 60 ? `${s} сек.` : `${Math.floor(s / 60)} мин ${s % 60} сек.`; }

export default async function GuestActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ visitorId: string }>;
  searchParams: Promise<{ page?: string; accountsPage?: string }>;
}) {
  const admin = await getCurrentUser();
  if (!admin) redirect("/login?next=/admin/analytics");
  if (admin.role !== "admin") redirect("/account");
  await ensureDatabase();
  const [{ visitorId }, query] = await Promise.all([params, searchParams]);
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(visitorId)) notFound();

  const requestedPage = Number.parseInt(query.page ?? "1", 10);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const requestedAccountsPage = Number.parseInt(query.accountsPage ?? "1", 10);
  const accountsPage = Number.isSafeInteger(requestedAccountsPage) && requestedAccountsPage > 0 ? requestedAccountsPage : 1;
  const pageSize = 50;
  const accountsPageSize = 20;
  const [countResult, events, linkedAccountRows, linkedAccountCountResult, catalog] = await Promise.all([
    client.execute({ sql: "SELECT COUNT(*) AS total FROM analytics_events WHERE visitor_id = ?", args: [visitorId] }),
    db.select().from(analyticsEvents).where(eq(analyticsEvents.visitorId, visitorId)).orderBy(desc(analyticsEvents.createdAt)).limit(pageSize).offset((page - 1) * pageSize),
    client.execute({
      sql: `SELECT DISTINCT u.id, u.full_name AS fullName, u.email
            FROM analytics_events e JOIN users u ON u.id = e.user_id
            WHERE e.visitor_id = ? ORDER BY u.full_name LIMIT ? OFFSET ?`,
      args: [visitorId, accountsPageSize, (accountsPage - 1) * accountsPageSize],
    }),
    client.execute({
      sql: `SELECT COUNT(DISTINCT u.id) AS total
            FROM analytics_events e JOIN users u ON u.id = e.user_id
            WHERE e.visitor_id = ?`,
      args: [visitorId],
    }),
    getCatalog(),
  ]);
  const total = Number(countResult.rows[0]?.total ?? 0);
  const linkedAccountTotal = Number(linkedAccountCountResult.rows[0]?.total ?? 0);
  const linkedAccountPages = Math.max(1, Math.ceil(linkedAccountTotal / accountsPageSize));
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (!total) notFound();
  const accounts = linkedAccountRows.rows.map((row) => ({
    id: String(row.id),
    fullName: String(row.fullName),
    email: String(row.email),
  }));
  const eventUserIds = [...new Set(events.flatMap((event) => event.userId ? [event.userId] : []))];
  const eventUsers = eventUserIds.length
    ? await db.select({ id: users.id, fullName: users.fullName, email: users.email }).from(users).where(inArray(users.id, eventUserIds))
    : [];
  const accountById = new Map([...accounts, ...eventUsers].map((account) => [account.id, account]));

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Link href="/admin/analytics" className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:text-gold-2"><ArrowLeft className="h-4 w-4" aria-hidden /> К аналитике</Link>
      <p className="eyebrow mb-2 mt-5">БРАУЗЕР · ЛОКАЛЬНЫЙ ID</p>
      <h1 className="h-display text-3xl">История браузера</h1>
      <p className="mt-2 text-sm text-mute">Все события этого случайного ID браузера. IP-адрес не собирается. Действия разных аккаунтов в одном браузере разделены по аккаунту.</p>

      <section className="card mt-6 p-5" aria-labelledby="linked-accounts-title">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="linked-accounts-title" className="flex items-center gap-2 font-display text-lg font-bold text-bone"><UserRound className="h-4 w-4 text-gold" aria-hidden /> Аккаунты, входившие с этого браузера</h2>{linkedAccountTotal ? <span className="text-xs text-mute">{linkedAccountTotal} аккаунтов · страница {accountsPage} из {linkedAccountPages}</span> : null}</div>
        {accounts.length ? <div className="mt-3 flex flex-wrap gap-2">{accounts.map((account) => <Link key={account.id} href={`/admin/analytics/${account.id}`} className="rounded-full border border-gold/25 bg-gold/10 px-3 py-2 text-xs font-semibold text-gold-2 transition hover:bg-gold/20">{account.fullName} · {account.email} <span className="ml-1">→</span></Link>)}</div> : <p className="mt-2 text-sm text-mute">Пока только гостевые действия — связанного аккаунта нет.</p>}
        {linkedAccountPages > 1 ? <nav className="mt-4 flex items-center justify-between border-t border-line/70 pt-3" aria-label="Страницы аккаунтов браузера">{accountsPage > 1 ? <Link href={`/admin/analytics/visitor/${visitorId}?accountsPage=${accountsPage - 1}`} className="text-xs font-semibold text-gold-2">← Предыдущие аккаунты</Link> : <span />}{accountsPage < linkedAccountPages ? <Link href={`/admin/analytics/visitor/${visitorId}?accountsPage=${accountsPage + 1}`} className="text-xs font-semibold text-gold-2">Ещё аккаунты →</Link> : <span />}</nav> : null}
      </section>

      <section className="mt-8" aria-labelledby="visitor-events-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><h2 id="visitor-events-title" className="font-display text-2xl font-bold text-bone">Хронология</h2><p className="mt-1 text-xs text-mute">Показано {events.length} из {total} событий · по 50 на страницу</p></div>
          <span className="text-xs text-mute">Страница {page} из {totalPages}</span>
        </div>
        <div className="mt-4 space-y-2">{events.map((event) => {
          const details = parseDetails(event.details);
          const account = event.userId ? accountById.get(event.userId) : null;
          return <article key={event.id} className="card p-4">
            <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start"><p className="text-sm font-semibold text-bone">{LABELS[event.event] ?? event.event}{event.productName ? ` · ${event.productName}` : ""}{event.searchTerm ? ` · «${event.searchTerm}»` : ""}</p><time className="shrink-0 text-xs text-mute">{dateLabel(event.createdAt)}</time></div>
            <p className="mt-1 text-xs text-mute">Страница: {pageLabel(event.path, catalog.categories, catalog.products)}{event.durationMs ? ` · ${timeLabel(event.durationMs)} активного времени` : ""}</p>
            <p className="mt-1 text-xs text-mute">Кто: {account ? <Link href={`/admin/analytics/${account.id}`} className="font-semibold text-gold-2 hover:text-gold">{account.fullName} · открыть аналитику →</Link> : "гость без входа"}</p>
            {event.event === "order_placed" && typeof details.totalKopecks === "number" ? <p className="mt-2 text-xs text-gold-2">Заказ {String(details.orderNumber ?? "")} · {formatKopecks(details.totalKopecks)}</p> : null}
          </article>;
        })}</div>
        {totalPages > 1 ? <nav className="mt-5 flex items-center justify-between" aria-label="Страницы истории браузера">
          {page > 1 ? <Link href={`/admin/analytics/visitor/${visitorId}?page=${page - 1}`} className="btn btn-ghost !min-h-10 !text-[0.62rem]"><ArrowLeft className="h-4 w-4" aria-hidden /> Новее</Link> : <span />}
          <span className="text-xs text-mute">{page} / {totalPages}</span>
          {page < totalPages ? <Link href={`/admin/analytics/visitor/${visitorId}?page=${page + 1}`} className="btn btn-ghost !min-h-10 !text-[0.62rem]">Старее <ArrowRight className="h-4 w-4" aria-hidden /></Link> : <span />}
        </nav> : null}
      </section>
    </div>
  );
}
