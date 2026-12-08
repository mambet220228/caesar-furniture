import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Регистрация" };
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/account");
  return (
    <div className="container-app flex justify-center py-12 lg:py-16">
      <div className="w-full max-w-md">
        <div className="card p-6 sm:p-8">
          <p className="eyebrow mb-2">CAESAR CLUB</p>
          <h1 className="h-display text-3xl">Создать аккаунт</h1>
          <p className="mt-2 text-sm text-mute">
            Сохраните контакты, отслеживайте заказы и получайте подборки от консьержа.
          </p>
          <div className="mt-7">
            <AuthForm mode="register" />
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-mute">
          <Link href="/catalog" className="transition hover:text-gold-2">Вернуться в каталог</Link>
        </p>
      </div>
    </div>
  );
}
