import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { ArrowRight, LayoutDashboard, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { db, ensureDatabase } from "@/db";
import { orderItems, orders, orderStatusHistory, userProfileChanges } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";
import { formatKopecks } from "@/lib/money";
import { orderStatusLabel } from "@/lib/order-status";
import { ProfileEditor } from "@/components/ProfileEditor";
import { ProfileChangeLog } from "@/components/ProfileChangeLog";

export const metadata: Metadata = { title: "Личный кабинет" };
export const dynamic = "force-dynamic";

type Delivery = {
  method?: string;
  city?: string;
  address?: string;
  services?: { lift?: boolean; assembly?: boolean };
};

const PAYMENT_LABELS: Record<string, string> = {
  receipt: "При получении",
  online_demo: "Онлайн (демо, без списания)",
};

function parseDelivery(value: string): Delivery {
  try {
    return JSON.parse(value) as Delivery;
  } catch {
    return {};
  }
}

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await ensureDatabase();
  const [userOrders, profileChanges] = await Promise.all([
    db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt)).limit(20),
    db.select().from(userProfileChanges).where(eq(userProfileChanges.userId, user.id)).orderBy(desc(userProfileChanges.createdAt)).limit(20),
  ]);
  const ids = userOrders.map((order) => order.id);
  const [historyRows, itemRows] = ids.length
    ? await Promise.all([
        db
          .select()
          .from(orderStatusHistory)
          .where(inArray(orderStatusHistory.orderId, ids))
          .orderBy(desc(orderStatusHistory.createdAt)),
        db.select().from(orderItems).where(inArray(orderItems.orderId, ids)),
      ])
    : [[], []];
  const historyByOrder = new Map<string, typeof historyRows>();
  for (const row of historyRows) {
    const list = historyByOrder.get(row.orderId) ?? [];
    list.push(row);
    historyByOrder.set(row.orderId, list);
  }
  const itemsByOrder = new Map<string, typeof itemRows>();
  for (const row of itemRows) {
    const list = itemsByOrder.get(row.orderId) ?? [];
    list.push(row);
    itemsByOrder.set(row.orderId, list);
  }

  return (
    <div className="container-app pt-8 lg:pt-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow mb-2">Личный кабинет</p>
          <h1 className="h-display text-3xl">Здравствуйте, {user.fullName.split(" ")[1] ?? user.fullName}</h1>
          <p className="mt-2 text-sm text-mute">Здесь хранятся ваши контакты и история заказов.</p>
        </div>
        <LogoutButton />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[360px_1fr]">
        <section className="card h-fit p-6" aria-label="Данные профиля">
          <h2 className="font-display text-xl font-bold text-bone">Профиль</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex gap-3">
              <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
              <div>
                <dt className="text-xs text-mute">ФИО</dt>
                <dd className="text-bone/90">{user.fullName}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
              <div>
                <dt className="text-xs text-mute">Телефон</dt>
                <dd className="text-bone/90">{user.phone}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
              <div>
                <dt className="text-xs text-mute">Почта</dt>
                <dd className="break-all text-bone/90">{user.email}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
              <div>
                <dt className="text-xs text-mute">Город и адрес доставки</dt>
                <dd className="text-bone/90">{[user.city, user.address].filter(Boolean).join(", ") || "Не указаны"}</dd>
              </div>
            </div>
          </dl>
          <ProfileEditor
            key={`${user.fullName}|${user.phone}|${user.email}|${user.city}|${user.address}`}
            initial={{ fullName: user.fullName, phone: user.phone, email: user.email, city: user.city, address: user.address }}
            endpoint="/api/account/profile"
          />
          <ProfileChangeLog changes={profileChanges} />
          {user.role === "admin" ? (
            <Link href="/admin" className="btn btn-gold mt-3 w-full !min-h-11 !text-[0.66rem]">
              <LayoutDashboard className="h-4 w-4" aria-hidden />
              Открыть админ-панель
            </Link>
          ) : null}
          <Link href="/catalog" className="btn btn-ghost mt-3 w-full !min-h-11 !text-[0.66rem]">
            Перейти в каталог
            <ArrowRight className="h-4 w-4 text-gold" aria-hidden />
          </Link>
        </section>

        <section className="card p-6" aria-label="История заказов">
          <h2 className="font-display text-xl font-bold text-bone">История заказов</h2>
          {userOrders.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-line p-8 text-center">
              <p className="text-sm text-mute">Заказов пока нет. Выберите мебель в каталоге.</p>
              <Link href="/catalog" className="btn btn-gold mt-5 !px-6 !py-3">
                Смотреть каталог
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {userOrders.map((order) => {
                const delivery = parseDelivery(order.delivery);
                const history = historyByOrder.get(order.id) ?? [];
                const items = itemsByOrder.get(order.id) ?? [];
                return (
                  <details key={order.id} className="group rounded-2xl border border-line bg-lift/30 p-4 open:border-gold/40">
                    <summary className="cursor-pointer list-none">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-semibold text-bone">Заказ {order.orderNumber}</p>
                          <p className="text-xs text-mute">
                            {new Date(order.createdAt).toLocaleDateString("ru-RU")} · {orderStatusLabel(order.status)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="font-semibold text-gold-2">{formatKopecks(order.total)}</p>
                          <span className="text-xs text-gold transition group-open:rotate-180" aria-hidden>⌄</span>
                        </div>
                      </div>
                    </summary>
                    <div className="mt-4 grid gap-4 border-t border-line/60 pt-4 lg:grid-cols-2">
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-mute">Состав заказа</h3>
                        <ul className="mt-2 space-y-2 text-sm">
                          {items.map((item) => (
                            <li key={item.id} className="flex justify-between gap-3">
                              <span className="text-bone/90">
                                {item.name}
                                <span className="block text-xs text-mute">{item.variantName} · {item.qty} шт.</span>
                              </span>
                              <span className="shrink-0 text-bone">{formatKopecks(item.sumKopecks)}</span>
                            </li>
                          ))}
                        </ul>
                        <p className="mt-3 text-xs text-mute">
                          {delivery.method === "pickup"
                            ? "Самовывоз из шоурума"
                            : [delivery.city, delivery.address].filter(Boolean).join(", ") || "Курьерская доставка"}
                        </p>
                        <p className="mt-1 text-xs text-mute">Оплата: {PAYMENT_LABELS[order.payment] ?? order.payment}</p>
                        {order.comment ? <p className="mt-2 text-xs text-bone/75">Комментарий: {order.comment}</p> : null}
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-mute">Статусы</h3>
                        <ol className="mt-2 space-y-2">
                          {history.map((event) => (
                            <li key={event.id} className="flex gap-2.5 text-sm">
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold" aria-hidden />
                              <div>
                                <p className="text-bone/90">
                                  {event.fromStatus ? `${orderStatusLabel(event.fromStatus)} → ` : ""}
                                  <span className="font-semibold text-gold-2">{orderStatusLabel(event.toStatus)}</span>
                                </p>
                                <p className="text-xs text-mute">
                                  {new Date(event.createdAt).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Moscow" })} МСК · {event.changedByName}
                                </p>
                                {event.comment ? <p className="mt-0.5 text-xs text-bone/75">{event.comment}</p> : null}
                              </div>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </details>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
