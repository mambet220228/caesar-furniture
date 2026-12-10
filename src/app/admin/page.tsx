import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, inArray } from "drizzle-orm";
import {
  ClipboardList,
  CreditCard,
  DatabaseBackup,
  BarChart3,
  Mail,
  MapPin,
  Package,
  PackageSearch,
  Phone,
  Save,
  Settings,
  ShieldCheck,
  Truck,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { db, ensureDatabase } from "@/db";
import { orders, orderStatusHistory, subscribers } from "@/db/schema";
import { getCatalog } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth";
import { formatKopecks } from "@/lib/money";
import { ORDER_STATUSES, orderStatusLabel } from "@/lib/order-status";
import { LogoutButton } from "@/components/LogoutButton";
import { PageHeader } from "@/components/Static";
import { updateOrderStatus } from "./actions";

export const metadata: Metadata = {
  title: "Админ-панель",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type Customer = { name?: string; phone?: string; email?: string };
type Delivery = {
  method?: string;
  city?: string;
  address?: string;
  services?: { lift?: boolean; assembly?: boolean };
};
type OrderItem = {
  name?: string;
  variant?: string;
  dimensions?: string;
  qty?: number;
  sum?: number;
};

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

const PAYMENT_LABELS: Record<string, string> = {
  receipt: "При получении",
  online_demo: "Онлайн (не подключено, без списания)",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/account");

  await ensureDatabase();
  const [allOrders, allSubscribers, catalog] = await Promise.all([
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(200),
    db.select().from(subscribers).orderBy(desc(subscribers.createdAt)).limit(100),
    getCatalog(),
  ]);
  const orderIds = allOrders.map((order) => order.id);
  const historyRows = orderIds.length
    ? await db
        .select()
        .from(orderStatusHistory)
        .where(inArray(orderStatusHistory.orderId, orderIds))
        .orderBy(desc(orderStatusHistory.createdAt))
    : [];
  const historyByOrder = new Map<string, typeof historyRows>();
  for (const row of historyRows) {
    const list = historyByOrder.get(row.orderId) ?? [];
    list.push(row);
    historyByOrder.set(row.orderId, list);
  }

  const newOrders = allOrders.filter((order) => order.status === "new").length;
  const revenue = allOrders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.total, 0);
  const lowStock = catalog.products.reduce(
    (sum, product) =>
      sum + product.variants.filter((variant) => variant.inStock && (variant.stock ?? 0) <= 2).length,
    0
  );
  const query = await searchParams;

  return (
    <div className="container-app pt-8 lg:pt-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeader
          eyebrow="CAESAR ADMIN"
          title="Панель управления"
          description="Заказы, покупатели, каталог и аналитика поведения — в одной панели."
        />
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/" className="btn btn-ghost !min-h-10 !px-4 !text-[0.62rem]">
            На сайт
          </Link>
          <LogoutButton />
        </div>
      </div>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Разделы админ-панели">
        {[
          { href: "/admin", label: "Заказы", icon: ClipboardList },
          { href: "/admin/products", label: "Товары и склад", icon: PackageSearch },
          { href: "/admin/analytics", label: "Аналитика", icon: BarChart3 },
          { href: "/admin/settings", label: "Безопасность", icon: Settings },
          { href: "/api/admin/backup", label: "Скачать backup", icon: DatabaseBackup },
        ].map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-lift/50 px-4 text-xs font-semibold text-bone/85 transition hover:border-gold/50 hover:text-gold-2"
          >
            <item.icon className="h-4 w-4 text-gold" aria-hidden />
            {item.label}
          </a>
        ))}
      </nav>

      {query.error === "stock" ? (
        <p className="mt-5 rounded-xl border border-red-400/40 bg-red-400/10 p-4 text-sm text-red-200" role="alert">
          Недостаточно товара на складе, чтобы возобновить заказ. Сначала пополните остатки.
        </p>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Всего заказов", value: String(allOrders.length), icon: ClipboardList },
          { label: "Новые заказы", value: String(newOrders), icon: Package },
          { label: "Сумма заказов", value: formatKopecks(revenue), icon: Wallet },
          { label: "Подписчики", value: String(allSubscribers.length), icon: Users },
          { label: "Мало на складе", value: String(lowStock), icon: PackageSearch },
        ].map((stat) => (
          <div key={stat.label} className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mute">{stat.label}</p>
              <stat.icon className="h-4 w-4 text-gold" aria-hidden />
            </div>
            <p className="mt-3 font-display text-2xl font-bold text-bone">{stat.value}</p>
          </div>
        ))}
      </div>

      <section className="mt-8" aria-labelledby="orders-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="orders-title" className="font-display text-2xl font-bold text-bone">
            Заказы
          </h2>
          <span className="rounded-full border border-gold/30 bg-gold/5 px-3 py-1 text-xs text-gold-2">
            {allOrders.length} записей
          </span>
        </div>

        {allOrders.length === 0 ? (
          <div className="card p-8 text-center text-sm text-mute">
            Заказов пока нет. Они появятся здесь после оформления покупателями.
          </div>
        ) : (
          <div className="space-y-4">
            {allOrders.map((order) => {
              const customer = parseJson<Customer>(order.customer, {});
              const delivery = parseJson<Delivery>(order.delivery, {});
              const items = parseJson<OrderItem[]>(order.items, []);
              const services = [
                delivery.services?.lift ? "подъём на этаж" : null,
                delivery.services?.assembly ? "сборка мебели" : null,
              ].filter(Boolean);
              const history = historyByOrder.get(order.id) ?? [];

              return (
                <article key={order.id} className="card p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-3 border-b border-line/60 pb-4 sm:flex-row sm:items-start">
                    <div>
                      <p className="font-mono text-lg font-bold tracking-[0.08em] text-gold-2">
                        {order.orderNumber}
                      </p>
                      <p className="mt-1 text-xs text-mute">
                        {new Date(order.createdAt).toLocaleString("ru-RU")} · {orderStatusLabel(order.status)}
                      </p>
                    </div>
                    <p className="font-display text-2xl font-bold text-bone">{formatKopecks(order.total)}</p>
                  </div>

                  <div className="mt-5 grid gap-5 lg:grid-cols-3">
                    <div>
                      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-mute">
                        <UserRound className="h-4 w-4 text-gold" aria-hidden />
                        Покупатель
                      </h3>
                      <p className="mt-3 font-semibold text-bone">{customer.name || "—"}</p>
                      <a href={`tel:${customer.phone ?? ""}`} className="mt-2 flex items-center gap-2 text-sm text-bone/85 hover:text-gold-2">
                        <Phone className="h-3.5 w-3.5 text-gold" aria-hidden />
                        {customer.phone || "—"}
                      </a>
                      <a href={`mailto:${customer.email ?? ""}`} className="mt-1.5 flex items-center gap-2 break-all text-sm text-bone/85 hover:text-gold-2">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />
                        {customer.email || "—"}
                      </a>
                    </div>

                    <div>
                      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-mute">
                        <Truck className="h-4 w-4 text-gold" aria-hidden />
                        Доставка и условия
                      </h3>
                      <p className="mt-3 text-sm text-bone/90">
                        {delivery.method === "pickup" ? "Самовывоз из шоурума" : "Курьерская доставка"}
                      </p>
                      {delivery.method !== "pickup" ? (
                        <p className="mt-1.5 flex items-start gap-2 text-sm text-mute">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />
                          {[delivery.city, delivery.address].filter(Boolean).join(", ") || "Адрес не указан"}
                        </p>
                      ) : null}
                      <p className="mt-2 text-xs text-mute">
                        Услуги: {services.length ? services.join(", ") : "не выбраны"}
                      </p>
                      <p className="mt-1.5 flex items-center gap-2 text-xs text-mute">
                        <CreditCard className="h-3.5 w-3.5 text-gold" aria-hidden />
                        {PAYMENT_LABELS[order.payment] ?? order.payment}
                      </p>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-mute">Состав заказа</h3>
                      <ul className="mt-3 space-y-2 text-sm">
                        {items.map((item, index) => (
                          <li key={index} className="flex justify-between gap-3">
                            <span className="text-bone/90">
                              {item.name || "Товар"}
                              <span className="block text-xs text-mute">
                                {item.variant} · {item.dimensions} · {item.qty} шт.
                              </span>
                            </span>
                            <span className="shrink-0 text-bone">{formatKopecks(item.sum ?? 0)}</span>
                          </li>
                        ))}
                      </ul>
                      <dl className="mt-3 space-y-1 border-t border-line/50 pt-3 text-xs text-mute">
                        <div className="flex justify-between gap-3">
                          <dt>Товары</dt>
                          <dd>{formatKopecks(order.subtotal)}</dd>
                        </div>
                        {order.discount > 0 ? (
                          <div className="flex justify-between gap-3 text-gold-2">
                            <dt>Скидка {order.promo ? `(${order.promo})` : ""}</dt>
                            <dd>−{formatKopecks(order.discount)}</dd>
                          </div>
                        ) : null}
                        <div className="flex justify-between gap-3">
                          <dt>Доставка</dt>
                          <dd>{order.shipping === 0 ? "бесплатно" : formatKopecks(order.shipping)}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>Услуги</dt>
                          <dd>{order.services === 0 ? "—" : formatKopecks(order.services)}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  {order.comment ? (
                    <p className="mt-5 rounded-xl border border-line bg-lift/50 p-3 text-sm text-mute">
                      <span className="font-semibold text-bone">Комментарий:</span> {order.comment}
                    </p>
                  ) : null}

                  {history.length > 0 ? (
                    <div className="mt-5 rounded-xl border border-line bg-lift/30 p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-mute">История заказа</h3>
                      <ol className="mt-3 space-y-3">
                        {history.map((event) => (
                          <li key={event.id} className="flex gap-3 text-sm">
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold" aria-hidden />
                            <div>
                              <p className="text-bone/90">
                                {event.fromStatus ? `${orderStatusLabel(event.fromStatus)} → ` : ""}
                                <span className="font-semibold text-gold-2">{orderStatusLabel(event.toStatus)}</span>
                              </p>
                              <p className="mt-0.5 text-xs text-mute">
                                {new Date(event.createdAt).toLocaleString("ru-RU")} · {event.changedByName}
                              </p>
                              {event.comment ? <p className="mt-1 text-xs text-bone/75">{event.comment}</p> : null}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ) : null}

                  <form action={updateOrderStatus} className="mt-5 flex flex-col gap-3 border-t border-line/60 pt-4 sm:flex-row sm:items-end">
                    <input type="hidden" name="id" value={order.id} />
                    <label className="block sm:max-w-56">
                      <span className="label">Статус заказа</span>
                      <select name="status" defaultValue={order.status} className="input">
                        {ORDER_STATUSES.map((status) => (
                          <option key={status.value} value={status.value}>
                            {status.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block flex-1">
                      <span className="label">Комментарий к изменению</span>
                      <input name="comment" maxLength={500} className="input" placeholder="Например: клиент подтвердил доставку" />
                    </label>
                    <button type="submit" className="btn btn-gold !min-h-11 !px-5 !text-[0.64rem]">
                      <Save className="h-4 w-4" aria-hidden />
                      Сохранить статус
                    </button>
                  </form>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-10" aria-labelledby="subscribers-title">
        <h2 id="subscribers-title" className="font-display text-2xl font-bold text-bone">
          Подписчики
        </h2>
        <div className="card mt-4 p-5 sm:p-6">
          {allSubscribers.length === 0 ? (
            <p className="text-sm text-mute">Подписчиков пока нет.</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {allSubscribers.map((subscriber) => (
                <li key={subscriber.email} className="flex items-center gap-2 rounded-xl border border-line bg-lift/40 px-3 py-2.5 text-sm">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />
                  <a href={`mailto:${subscriber.email}`} className="break-all text-bone/85 hover:text-gold-2">
                    {subscriber.email}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <p className="mt-6 flex items-center gap-2 text-xs text-mute">
        <ShieldCheck className="h-4 w-4 text-gold" aria-hidden />
        Доступ только для пользователя с ролью администратора.
      </p>
    </div>
  );
}
