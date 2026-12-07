import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CatalogView } from "@/components/CatalogView";
import { CATEGORIES, categoryById, type CategoryId } from "@/lib/products";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cat = CATEGORIES.find((c) => c.id === category);
  if (!cat) return { title: "Категория" };
  return { title: cat.name, description: cat.description };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (!CATEGORIES.some((c) => c.id === category)) notFound();
  const cat = categoryById(category as CategoryId);

  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs
        items={[{ href: "/catalog", label: "Каталог" }, { label: cat.name }]}
      />
      <Suspense>
        <CatalogView lockedCategory={cat.id} title={cat.name} description={cat.description} />
      </Suspense>
    </div>
  );
}
