import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowRight, LayoutDashboard, Mail, Phone, UserRound } from "lucide-react";
import { db, ensureDatabase } from "@/db";
import { orders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";
import { formatKopecks } from "@/lib/money";
import { orderStatusLabel } from "@/lib/order-status";

export const metadata: Metadata = { title: "Личный кабинет" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await ensureDatabase();
  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt))
    .limit(20);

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
          </dl>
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
            <ul className="mt-5 divide-y divide-line/70">
              {userOrders.map((order) => (
                <li key={order.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-bone">Заказ {order.orderNumber}</p>
                    <p className="text-xs text-mute">
                      {new Date(order.createdAt).toLocaleDateString("ru-RU")} · статус: {orderStatusLabel(order.status)}
                    </p>
                  </div>
                  <p className="font-semibold text-gold-2">{formatKopecks(order.total)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
