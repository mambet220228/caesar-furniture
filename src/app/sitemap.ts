import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, products } = await getCatalog();
  const url = process.env.SITE_URL ?? "http://127.0.0.1:3000";
  const staticRoutes = ["", "/catalog", "/promotions", "/delivery", "/returns", "/about", "/contacts"];

  return [
    ...staticRoutes.map((r) => ({
      url: `${url}${r}`,
      lastModified: new Date("2026-03-01"),
      changeFrequency: "weekly" as const,
      priority: r === "" ? 1 : 0.7,
    })),
    ...categories.map((c) => ({
      url: `${url}/catalog/${c.id}`,
      lastModified: new Date("2026-03-01"),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map((p) => ({
      url: `${url}/product/${p.slug}`,
      lastModified: new Date(p.createdAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
