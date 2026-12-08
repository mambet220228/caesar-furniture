import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Вход" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next =
    typeof params.next === "string" && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : undefined;
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : (next ?? "/account"));
  return (
    <div className="container-app flex justify-center py-12 lg:py-16">
      <div className="w-full max-w-md">
        <div className="card p-6 sm:p-8">
          <p className="eyebrow mb-2">Личный кабинет</p>
          <h1 className="h-display text-3xl">С возвращением</h1>
          <p className="mt-2 text-sm text-mute">Войдите, чтобы видеть историю заказов и данные профиля.</p>
          <div className="mt-7">
            <AuthForm mode="login" next={next} />
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-mute">
          <Link href="/catalog" className="transition hover:text-gold-2">Вернуться в каталог</Link>
        </p>
      </div>
    </div>
  );
}
