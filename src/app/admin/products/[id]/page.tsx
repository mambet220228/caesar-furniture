import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { db } from "@/db";
import { stockMovements } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata: Metadata = {
  title: "Редактирование товара",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin/products");
  if (user.role !== "admin") redirect("/account");
  const { id } = await params;
  const { categories, products } = await getCatalog();
  const product = products.find((item) => item.id === id);
  if (!product) notFound();
  const movements = await db
    .select()
    .from(stockMovements)
    .where(eq(stockMovements.productId, id))
    .orderBy(desc(stockMovements.createdAt))
    .limit(20);
  const reasonLabels: Record<string, string> = {
    order: "Заказ",
    cancel: "Отмена",
    reopen: "Возобновление",
    admin: "Ручное изменение",
  };

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Link href="/admin/products" className="inline-flex items-center gap-2 text-xs font-semibold text-gold transition hover:text-gold-2">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        К товарам
      </Link>
      <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="h-display text-3xl">{product.name}</h1>
          <p className="mt-2 text-sm text-mute">Редактирование карточки, вариантов и складских остатков.</p>
        </div>
        <Link href={`/product/${product.slug}`} className="btn btn-ghost shrink-0">
          <ExternalLink className="h-4 w-4 text-gold" aria-hidden />
          Открыть на сайте
        </Link>
      </div>
      <div className="mt-7 max-w-6xl">
        <ProductForm categories={categories} product={product} />
      </div>

      <section className="card mt-6 max-w-6xl p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-bone">Движения склада</h2>
        {movements.length === 0 ? (
          <p className="mt-3 text-sm text-mute">Изменений остатка пока не было.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line/60 text-sm">
            {movements.map((movement) => (
              <li key={movement.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-bone/90">
                    {reasonLabels[movement.reason] ?? movement.reason} · {movement.variantId.split(":").slice(1).join(":") || movement.variantId}
                  </p>
                  <p className="text-xs text-mute">{new Date(movement.createdAt).toLocaleString("ru-RU")} · {movement.comment}</p>
                </div>
                <p className={`font-semibold ${movement.change > 0 ? "text-emerald-300" : "text-gold-2"}`}>
                  {movement.change > 0 ? "+" : ""}{movement.change} шт.
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
