import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, DatabaseBackup, ShieldCheck } from "lucide-react";
import { databasePath } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { PasswordForm } from "@/components/admin/PasswordForm";

export const metadata: Metadata = {
  title: "Безопасность и backup",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin/settings");
  if (user.role !== "admin") redirect("/account");
  const localDatabase = Boolean(databasePath);

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Link href="/admin" className="inline-flex items-center gap-2 text-xs font-semibold text-gold transition hover:text-gold-2">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Назад в панель
      </Link>
      <p className="eyebrow mb-2 mt-4">CAESAR ADMIN</p>
      <h1 className="h-display text-3xl">Безопасность и резервные копии</h1>
      <p className="mt-2 max-w-2xl text-sm text-mute">
        Публичная ссылка видна в интернете. Смените стандартный пароль и периодически скачивайте копию базы.
      </p>

      <PasswordForm />

      <section className="card mt-6 max-w-2xl p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/30 bg-gold/10 text-gold">
            <DatabaseBackup className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-bone">
              {localDatabase ? "Резервная копия SQLite" : "Удалённая база данных"}
            </h2>
            {localDatabase ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-mute">
                  Скачивает согласованную копию базы с заказами, пользователями, товарами и остатками.
                  Автоматические копии также сохраняются рядом с базой.
                </p>
                <a href="/api/admin/backup" className="btn btn-gold mt-5">
                  <DatabaseBackup className="h-4 w-4" aria-hidden />
                  Скачать backup
                </a>
              </>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-mute">
                Сайт подключён к удалённой libSQL-базе. Резервные копии для неё нужно создавать и скачивать
                через панель провайдера базы данных; локальный SQLite-backup здесь недоступен.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="card mt-6 max-w-2xl p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/30 bg-gold/10 text-gold">
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-bone">Перед публичным запуском</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-mute">
              <li>Смените стандартный пароль администратора.</li>
              <li>Не отправляйте друзьям логин и пароль от админки.</li>
              <li>Закрывайте окно туннеля, когда сайт больше не нужен.</li>
              <li>Скачивайте backup после важных изменений каталога.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
