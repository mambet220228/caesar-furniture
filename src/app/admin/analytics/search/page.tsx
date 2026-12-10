import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { ArrowLeft, ArrowRight, Search, UserRound } from "lucide-react";
import { client, db, ensureDatabase } from "@/db";
import { analyticsEvents, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { pageLabel } from "@/lib/analytics-display";

export const metadata: Metadata = { title: "История поисковых запросов", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function dateLabel(value: Date) {
  return `${new Date(value).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Moscow" })} МСК`;
}

export default async function SearchHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ term?: string; page?: string }>;
}) {
  const admin = await getCurrentUser();
  if (!admin) redirect("/login?next=/admin/analytics");
  if (admin.role !== "admin") redirect("/account");
  await ensureDatabase();

  const params = await searchParams;
  const term = typeof params.term === "string" ? params.term.trim().slice(0, 120) : "";
  if (!term) notFound();
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const pageSize = 50;
  const [countResult, events, catalog] = await Promise.all([
    client.execute({ sql: "SELECT COUNT(*) AS total, COUNT(DISTINCT visitor_id) AS browsers, COUNT(DISTINCT user_id) AS accounts FROM analytics_events WHERE event = 'search' AND search_term = ?", args: [term] }),
    db.select().from(analyticsEvents).where(and(eq(analyticsEvents.event, "search"), eq(analyticsEvents.searchTerm, term))).orderBy(desc(analyticsEvents.createdAt)).limit(pageSize).offset((page - 1) * pageSize),
    getCatalog(),
  ]);
  const total = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (!total) notFound();

  const userIds = [...new Set(events.flatMap((event) => event.userId ? [event.userId] : []))];
  const people = userIds.length ? await db.select({ id: users.id, fullName: users.fullName, email: users.email }).from(users).where(inArray(users.id, userIds)) : [];
  const peopleById = new Map(people.map((person) => [person.id, person]));

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Link href="/admin/analytics" className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:text-gold-2"><ArrowLeft className="h-4 w-4" aria-hidden /> К общей аналитике</Link>
      <p className="eyebrow mb-2 mt-5">ДЕТАЛЬНЫЙ ОТЧЁТ · ПОИСК</p>
      <h1 className="h-display text-3xl">Запрос «{term}»</h1>
      <p className="mt-2 max-w-3xl text-sm text-mute">Запрос встречался {total} раз · {Number(countResult.rows[0]?.browsers ?? 0)} браузеров · {Number(countResult.rows[0]?.accounts ?? 0)} вошедших аккаунтов. Ниже — кто, когда и на какой странице искал; время указано по Москве.</p>

      <section className="mt-7" aria-labelledby="search-events-title">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 id="search-events-title" className="flex items-center gap-2 font-display text-2xl font-bold text-bone"><Search className="h-5 w-5 text-gold" aria-hidden /> История запросов</h2>
          <span className="text-xs text-mute">Показано {events.length} из {total} · по 50 на страницу · {page} / {totalPages}</span>
        </div>
        {events.length ? <div className="space-y-2">{events.map((event) => {
          const person = event.userId ? peopleById.get(event.userId) : null;
          const userHref = person ? `/admin/analytics/${person.id}` : `/admin/analytics/visitor/${event.visitorId}`;
          return <article key={event.id} className="card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-bone">{dateLabel(event.createdAt)}</p>
              <p className="mt-1 text-xs text-mute">Страница: {pageLabel(event.path, catalog.categories, catalog.products)} · браузер {event.visitorId.slice(0, 8)}… · сессия {event.sessionId.slice(0, 8)}…</p>
            </div>
            <Link href={userHref} className="flex shrink-0 items-center gap-2 text-xs font-semibold text-gold-2 hover:text-gold"><UserRound className="h-4 w-4" aria-hidden />{person ? `${person.fullName} · аналитика аккаунта` : "Гость · история браузера"}<ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>
          </article>;
        })}</div> : null}
        {totalPages > 1 ? <nav className="mt-5 flex items-center justify-between" aria-label="Страницы истории поискового запроса">
          {page > 1 ? <Link href={`/admin/analytics/search?term=${encodeURIComponent(term)}&page=${page - 1}`} className="btn btn-ghost !min-h-10 !text-[0.62rem]"><ArrowLeft className="h-4 w-4" aria-hidden /> Новее</Link> : <span />}
          <span className="text-xs text-mute">Страница {page} из {totalPages}</span>
          {page < totalPages ? <Link href={`/admin/analytics/search?term=${encodeURIComponent(term)}&page=${page + 1}`} className="btn btn-ghost !min-h-10 !text-[0.62rem]">Старее <ArrowRight className="h-4 w-4" aria-hidden /></Link> : <span />}
        </nav> : null}
      </section>
    </div>
  );
}
