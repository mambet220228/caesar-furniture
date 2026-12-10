import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, PackageSearch, Pencil, Plus, Search } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { formatKopecks } from "@/lib/money";
import { minProductPrice, totalStock } from "@/lib/products";
import { DeleteProductButton } from "@/components/admin/DeleteProductButton";

export const metadata: Metadata = {
  title: "Товары и склад",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; deleted?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin/products");
  if (user.role !== "admin") redirect("/account");

  const [{ products, categories }, query] = await Promise.all([getCatalog(), searchParams]);
  const search = (query.q ?? "").trim().toLowerCase();
  const list = products.filter((product) =>
    !search || [product.name, product.slug, product.description, ...product.tags].join(" ").toLowerCase().includes(search)
  );
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Link href="/admin" className="inline-flex items-center gap-2 text-xs font-semibold text-gold transition hover:text-gold-2">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Назад в панель
      </Link>
      <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow mb-2">CAESAR ADMIN · SQLITE</p>
          <h1 className="h-display text-3xl">Товары и склад</h1>
          <p className="mt-2 max-w-2xl text-sm text-mute">
            Каталог сайта читается непосредственно из базы. Цены, фото, варианты и остатки меняются здесь.
          </p>
        </div>
        <Link href="/admin/products/new" className="btn btn-gold shrink-0">
          <Plus className="h-4 w-4" aria-hidden />
          Добавить товар
        </Link>
      </div>

      {query.deleted ? (
        <p className="mt-5 rounded-xl border border-emerald-400/40 bg-emerald-400/10 p-4 text-sm text-emerald-200" role="status">
          Товар удалён из каталога.
        </p>
      ) : null}

      <form className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center" action="/admin/products">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden />
          <input name="q" defaultValue={query.q ?? ""} className="input !pl-10" placeholder="Название, slug или тег" aria-label="Поиск товара" />
        </div>
        <button type="submit" className="btn btn-ghost">Найти</button>
      </form>

      <div className="mt-6 space-y-3">
        {list.length === 0 ? (
          <div className="card p-10 text-center">
            <PackageSearch className="mx-auto h-8 w-8 text-gold" aria-hidden />
            <p className="mt-4 text-sm text-mute">Товары не найдены. Измените запрос или добавьте новый товар.</p>
          </div>
        ) : (
          list.map((product) => {
            const stock = totalStock(product);
            const low = product.variants.some((variant) => variant.inStock && (variant.stock ?? 0) <= 2);
            return (
              <article key={product.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={product.images[0]} alt="" className="h-20 w-16 rounded-xl bg-lift object-contain p-1" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-bone">{product.name}</h2>
                    {product.isNew ? <span className="rounded-full bg-gold px-2 py-0.5 text-[0.6rem] font-bold text-void">NEW</span> : null}
                    {low ? <span className="rounded-full border border-gold/40 bg-gold/10 px-2 py-0.5 text-[0.62rem] font-semibold text-gold-2">Мало на складе</span> : null}
                  </div>
                  <p className="mt-1 text-xs text-mute">
                    {categoryNames.get(product.category) ?? product.category} · {product.variants.length} вариантов · остаток {stock} шт.
                  </p>
                  <p className="mt-1 text-xs text-bone/70">/{product.slug}</p>
                </div>
                <p className="shrink-0 font-semibold text-gold-2">{formatKopecks(minProductPrice(product))}</p>
                <div className="flex shrink-0 items-center gap-2">
                  <Link href={`/admin/products/${product.id}`} className="btn btn-ghost !min-h-10 !px-3 !text-xs">
                    <Pencil className="h-4 w-4 text-gold" aria-hidden />
                    Изменить
                  </Link>
                  <DeleteProductButton id={product.id} name={product.name} />
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
