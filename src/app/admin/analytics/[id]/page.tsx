import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, Heart, PackageCheck, ShoppingBag, Timer } from "lucide-react";
import { db, ensureDatabase } from "@/db";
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

export default async function CustomerActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentUser();
  if (!admin) redirect("/login?next=/admin/analytics");
  if (admin.role !== "admin") redirect("/account");
  await ensureDatabase();
  const { id } = await params;
  const [customer] = await db.select({ id: users.id, fullName: users.fullName, email: users.email, phone: users.phone, city: users.city, address: users.address, createdAt: users.createdAt })
    .from(users).where(eq(users.id, id)).limit(1);
  if (!customer || customer.id === admin.id) notFound();

  const [events, customerOrders, profileChanges, catalog] = await Promise.all([
    db.select().from(analyticsEvents).where(eq(analyticsEvents.userId, id)).orderBy(desc(analyticsEvents.createdAt)).limit(1000),
    db.select().from(orders).where(eq(orders.userId, id)).orderBy(desc(orders.createdAt)).limit(250),
    db.select().from(userProfileChanges).where(eq(userProfileChanges.userId, id)).orderBy(desc(userProfileChanges.createdAt)).limit(50),
    getCatalog(),
  ]);
  const views = events.filter((event) => event.event === "product_view").length;
  const favorites = events.filter((event) => event.event === "favorite_add").length;
  const seconds = events.filter((event) => event.event === "page_time").reduce((sum, event) => sum + event.durationMs, 0);
  const paidTotal = customerOrders.filter((order) => order.status !== "cancelled").reduce((sum, order) => sum + order.total, 0);
  const customerPageStats = new Map<string, { views: number; timeMs: number; timedVisits: number }>();
  for (const event of events) {
    const row = customerPageStats.get(event.path) ?? { views: 0, timeMs: 0, timedVisits: 0 };
    if (event.event === "page_view") row.views += 1;
    if (event.event === "page_time" && event.durationMs > 0) {
      row.timeMs += event.durationMs;
      row.timedVisits += 1;
    }
    customerPageStats.set(event.path, row);
  }
  const mostVisitedPages = [...customerPageStats.entries()]
    .filter(([, stat]) => stat.views > 0 || stat.timedVisits > 0)
    .sort((a, b) => b[1].timeMs - a[1].timeMs)
    .slice(0, 8);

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

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "События", value: events.length, icon: PackageCheck },
          { label: "Просмотры товаров", value: views, icon: ShoppingBag },
          { label: "Добавления в избранное", value: favorites, icon: Heart },
          { label: "Активное время", value: timeLabel(seconds), icon: Timer },
          { label: "Заказы · сумма", value: `${customerOrders.length} · ${formatKopecks(paidTotal)}`, icon: ShoppingBag },
        ].map((stat) => <article key={stat.label} className="card p-5"><p className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-mute">{stat.label}<stat.icon className="h-4 w-4 text-gold" aria-hidden /></p><p className="mt-3 font-display text-xl font-bold text-bone">{stat.value}</p></article>)}
      </div>

      <section className="mt-8" aria-labelledby="customer-pages-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="customer-pages-title" className="font-display text-2xl font-bold text-bone">Страницы и время пользователя</h2>
          <span className="text-xs text-mute">по последним 1 000 событиям</span>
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
        <h2 id="orders-title" className="font-display text-2xl font-bold text-bone">Оформленные заказы</h2>
        {customerOrders.length ? <div className="mt-4 space-y-3">{customerOrders.map((order) => <article key={order.id} className="card flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center"><div><p className="font-mono text-sm font-bold text-gold-2">{order.orderNumber}</p><p className="mt-1 text-xs text-mute">{dateLabel(order.createdAt)} · {order.status}</p></div><p className="font-display text-xl font-bold text-bone">{formatKopecks(order.total)}</p></article>)}</div> : <p className="card mt-4 p-5 text-sm text-mute">Заказов, оформленных из этого аккаунта, пока нет.</p>}
        <p className="mt-2 text-xs text-mute">Заказы в демонстрационном режиме не означают, что оплата прошла.</p>
      </section>

      <section className="mt-8" aria-labelledby="timeline-title">
        <div className="flex items-center justify-between gap-3"><h2 id="timeline-title" className="font-display text-2xl font-bold text-bone">Хронология действий</h2><span className="text-xs text-mute">до 1 000 последних событий</span></div>
        {events.length ? <div className="mt-4 space-y-2">{events.map((event: EventRow) => {
          const details = parseDetails(event.details);
          const product = event.productName ? ` · ${event.productName}` : "";
          const search = event.searchTerm ? ` · «${event.searchTerm}»` : "";
          const orderItems = Array.isArray(details.items) ? details.items as Array<{ name?: string; qty?: number; sum?: number }> : [];
          return <article key={event.id} className="card p-4"><div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start"><p className="text-sm font-semibold text-bone">{LABELS[event.event] ?? event.event}{product}{search}</p><time className="shrink-0 text-xs text-mute">{dateLabel(event.createdAt)}</time></div><p className="mt-1 text-xs text-mute">Страница: {pageLabel(event.path, catalog.categories, catalog.products)}{event.durationMs ? ` · ${timeLabel(event.durationMs)} активного времени` : ""}</p>{["cart_add", "cart_quantity"].includes(event.event) && typeof details.quantity === "number" && typeof details.unitPriceKopecks === "number" ? <p className="mt-2 text-xs text-gold-2">{details.quantity} шт. · {formatKopecks(details.unitPriceKopecks)} за шт. · {formatKopecks(details.quantity * details.unitPriceKopecks)}</p> : null}{event.event === "order_placed" ? <div className="mt-3 rounded-xl border border-gold/20 bg-gold/5 p-3 text-xs text-gold-2"><p>Заказ {String(details.orderNumber ?? "")} · {typeof details.totalKopecks === "number" ? formatKopecks(details.totalKopecks) : ""}</p>{orderItems.map((item, index) => <p key={`${item.name}-${index}`} className="mt-1 text-bone/80">{item.name} × {item.qty ?? 1}{typeof item.sum === "number" ? ` · ${formatKopecks(item.sum)}` : ""}</p>)}</div> : null}</article>;
        })}</div> : <p className="card mt-4 p-8 text-center text-sm text-mute">Пока нет действий. После просмотра витрины, поиска или добавления товара они появятся здесь.</p>}
      </section>
    </div>
  );
}
