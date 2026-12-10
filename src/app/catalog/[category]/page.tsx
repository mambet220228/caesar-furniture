import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CatalogView } from "@/components/CatalogView";
import { getCatalog } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const { categories } = await getCatalog();
  const cat = categories.find((c) => c.id === category);
  if (!cat) return { title: "Категория" };
  return { title: cat.name, description: cat.description };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const { categories } = await getCatalog();
  const cat = categories.find((c) => c.id === category);
  if (!cat) notFound();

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
