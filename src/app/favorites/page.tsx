import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FavoritesView } from "@/components/FavoritesView";

export const metadata: Metadata = {
  title: "Избранное",
  description: "Сохранённые товары CAESAR FURNITURE.",
};

export default function FavoritesPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs items={[{ label: "Избранное" }]} />
      <p className="eyebrow mb-2">CAESAR FURNITURE</p>
      <h1 className="h-display mb-8 text-[clamp(1.8rem,4.5vw,2.9rem)]">Избранное</h1>
      <FavoritesView />
    </div>
  );
}
