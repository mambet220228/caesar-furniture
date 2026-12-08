import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const url = process.env.SITE_URL ?? "http://127.0.0.1:3000";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/cart", "/checkout", "/order", "/account", "/admin", "/login", "/register", "/api/"],
      },
    ],
    sitemap: `${url}/sitemap.xml`,
  };
}
