import type { MetadataRoute } from "next";
import { CATEGORIES, PRODUCTS } from "@/lib/products";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = process.env.SITE_URL ?? "http://127.0.0.1:3000";
  const staticRoutes = ["", "/catalog", "/promotions", "/delivery", "/returns", "/about", "/contacts"];

  return [
    ...staticRoutes.map((r) => ({
      url: `${url}${r}`,
      lastModified: new Date("2026-03-01"),
      changeFrequency: "weekly" as const,
      priority: r === "" ? 1 : 0.7,
    })),
    ...CATEGORIES.map((c) => ({
      url: `${url}/catalog/${c.id}`,
      lastModified: new Date("2026-03-01"),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...PRODUCTS.map((p) => ({
      url: `${url}/product/${p.slug}`,
      lastModified: new Date(p.createdAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
