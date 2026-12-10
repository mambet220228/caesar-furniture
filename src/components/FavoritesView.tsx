"use client";

import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { useCatalog, useFavorites } from "@/components/providers";
import { ProductCard } from "@/components/ProductCard";

export function FavoritesView() {
  const fav = useFavorites();
  const { productById } = useCatalog();

  if (!fav.ready) {
    return (
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton aspect-[3/4.6]" />
        ))}
      </div>
    );
  }

  const items = fav.ids
    .map((id) => productById(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
        <span className="grid h-20 w-20 place-items-center rounded-full border border-gold/30 bg-gold/5 text-gold">
          <Heart className="h-8 w-8" aria-hidden />
        </span>
        <h2 className="mt-6 font-display text-2xl font-bold text-bone">В избранном пусто</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-mute">
          Нажимайте на сердце у товаров, чтобы собрать свою подборку. Она сохранится даже после перезагрузки страницы.
        </p>
        <Link href="/catalog" className="btn btn-gold mt-7">
          Перейти в каталог
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((p) => (
        <li key={p.id}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
