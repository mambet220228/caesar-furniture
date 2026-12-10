import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata: Metadata = {
  title: "Новый товар",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin/products/new");
  if (user.role !== "admin") redirect("/account");
  const { categories } = await getCatalog();

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Link href="/admin/products" className="inline-flex items-center gap-2 text-xs font-semibold text-gold transition hover:text-gold-2">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        К товарам
      </Link>
      <h1 className="h-display mt-4 text-3xl">Новый товар</h1>
      <p className="mt-2 text-sm text-mute">После сохранения товар сразу появится в каталоге и станет доступен для заказа.</p>
      <div className="mt-7 max-w-6xl">
        <ProductForm categories={categories} />
      </div>
    </div>
  );
}
