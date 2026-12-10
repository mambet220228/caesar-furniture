import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db, ensureDatabase } from "@/db";
import { analyticsEvents } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { formatKopecks } from "@/lib/money";

export const metadata: Metadata = { title: "История гостя", robots: { index: false, follow: false } };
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

export default async function GuestActivityPage({ params }: { params: Promise<{ visitorId: string }> }) {
  const admin = await getCurrentUser();
  if (!admin) redirect("/login?next=/admin/analytics");
  if (admin.role !== "admin") redirect("/account");
  await ensureDatabase();
  const { visitorId } = await params;
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(visitorId)) notFound();
  const events = await db.select().from(analyticsEvents).where(eq(analyticsEvents.visitorId, visitorId)).orderBy(desc(analyticsEvents.createdAt)).limit(1000);
  if (!events.length) notFound();
  const linkedUser = events.find((event) => event.userId)?.userId;
  if (linkedUser) redirect(`/admin/analytics/${linkedUser}`);

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Link href="/admin/analytics" className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:text-gold-2"><ArrowLeft className="h-4 w-4" aria-hidden /> К аналитике</Link>
      <p className="eyebrow mb-2 mt-5">АНОНИМНЫЙ ПОСЕТИТЕЛЬ</p>
      <h1 className="h-display text-3xl">История визитов</h1>
      <p className="mt-2 text-sm text-mute">Гостевая история хранится локально и привязана к случайному идентификатору браузера, без IP-адреса.</p>
      <section className="mt-8" aria-labelledby="visitor-events-title">
        <h2 id="visitor-events-title" className="font-display text-2xl font-bold text-bone">Действия</h2>
        <div className="mt-4 space-y-2">{events.map((event) => {
          const details = parseDetails(event.details);
          return <article key={event.id} className="card p-4"><div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start"><p className="text-sm font-semibold text-bone">{LABELS[event.event] ?? event.event}{event.productName ? ` · ${event.productName}` : ""}{event.searchTerm ? ` · «${event.searchTerm}»` : ""}</p><time className="shrink-0 text-xs text-mute">{dateLabel(event.createdAt)}</time></div><p className="mt-1 break-all font-mono text-[0.7rem] text-mute">{event.path}{event.durationMs ? ` · ${timeLabel(event.durationMs)} активного времени` : ""}</p>{event.event === "order_placed" && typeof details.totalKopecks === "number" ? <p className="mt-2 text-xs text-gold-2">Заказ {String(details.orderNumber ?? "")} · {formatKopecks(details.totalKopecks)}</p> : null}</article>;
        })}</div>
      </section>
    </div>
  );
}
