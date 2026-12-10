import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ProductView } from "@/components/ProductView";
import { ProductCard } from "@/components/ProductCard";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import {
  getCatalog,
  getProductBySlug,
  pairedCatalogProducts,
  relatedCatalogProducts,
} from "@/lib/catalog";
import { inStock, type Product } from "@/lib/products";
import { formatKopecks } from "@/lib/money";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/pricing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Товар" };
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: {
      title: `${product.name} — CAESAR FURNITURE`,
      description: product.description.slice(0, 160),
      images: [product.images[0]],
      type: "website",
    },
  };
}

function Row({ title, ids, items }: { title: string; ids?: string; items: Product[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-16" aria-label={title} id={ids}>
      <h2 className="font-display text-xl font-bold text-bone sm:text-2xl">{title}</h2>
      <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 lg:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { products, categories } = await getCatalog();
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();

  const category = categories.find((item) => item.id === product.category) ?? categories[0];
  const related = relatedCatalogProducts(product, products, 4);
  const pairs = pairedCatalogProducts(product, products, 4);
  const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images.map((src) => `${siteUrl}${src}`),
    brand: { "@type": "Brand", name: "CAESAR FURNITURE" },
    category: category.name,
    offers: {
      "@type": "Offer",
      price: (product.priceKopecks / 100).toFixed(0),
      priceCurrency: "RUB",
      availability: inStock(product)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="container-app pt-8 lg:pt-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Breadcrumbs
        items={[
          { href: "/catalog", label: "Каталог" },
          { href: `/catalog/${category.id}`, label: category.name },
          { label: product.name },
        ]}
      />
      <ProductView key={product.id} product={product} />

      {pairs.length > 0 ? (
        <section className="mt-20" aria-labelledby="pairs-title">
          <p className="eyebrow mb-2">Собрать интерьер</p>
          <h2 id="pairs-title" className="font-display text-xl font-bold text-bone sm:text-2xl">
            Дополните пространство
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 lg:grid-cols-4">
            {pairs.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}

      <Row title="Похожие товары" items={related} />
      <RecentlyViewed excludeSlug={product.slug} />
    </div>
  );
}
