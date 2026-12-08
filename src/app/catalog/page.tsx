import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CatalogView } from "@/components/CatalogView";

export const metadata: Metadata = {
  title: "Каталог",
  description:
    "Каталог CAESAR FURNITURE: диваны, кресла, столы, свет и декор с галереей, размерами и вариантами отделки.",
};

function CatalogFallback() {
  return (
    <div className="mt-8 grid grid-cols-2 gap-4 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="skeleton aspect-[3/4.6]" />
      ))}
    </div>
  );
}

export default function CatalogPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs items={[{ label: "Каталог" }]} />
      <Suspense fallback={<CatalogFallback />}>
        <CatalogView description="Диваны, кресла, столы, свет и декор. 12 моделей с реальными габаритами, материалами и вариантами отделки." />
      </Suspense>
    </div>
  );
}
