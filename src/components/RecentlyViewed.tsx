"use client";

import { useCatalog, useRecent } from "@/components/providers";
import { ProductCard } from "@/components/ProductCard";
import { Clock } from "lucide-react";

export function RecentlyViewed({
  excludeSlug,
  title = "Вы недавно смотрели",
}: {
  excludeSlug?: string;
  title?: string;
}) {
  const recent = useRecent();
  const { productBySlug } = useCatalog();
  if (!recent.ready) return null;

  const items = recent.slugs
    .filter((s) => s !== excludeSlug)
    .map((s) => productBySlug(s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 6);

  if (items.length === 0) return null;

  return (
    <section aria-label={title} className="mt-16">
      <div className="mb-5 flex items-center gap-3">
        <Clock className="h-4 w-4 text-gold" aria-hidden />
        <h2 className="font-display text-xl font-bold text-bone sm:text-2xl">{title}</h2>
      </div>
      <div className="snap-row lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible">
        {items.map((p) => (
          <div key={p.id} className="w-[42vw] min-w-[160px] sm:w-[220px] lg:w-auto">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}
