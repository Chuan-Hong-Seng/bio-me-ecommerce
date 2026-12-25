import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { siteOrigin } from "@/lib/site-url";

/** Public pages for search engines. Built per request so new products show up without a redeploy. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const origin = siteOrigin();
  const { products, goals } = await getCatalog();
  const abs = (path: string) => new URL(path, origin).href;

  return [
    { url: abs("/"), changeFrequency: "weekly", priority: 1 },
    { url: abs("/shop"), changeFrequency: "weekly", priority: 0.9 },
    ...goals.map((g) => ({ url: abs(`/shop/${g.id}`), changeFrequency: "weekly" as const, priority: 0.85 })),
    ...products.map((p) => ({
      url: abs(`/products/${encodeURIComponent(p.slug)}`),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: [...new Set([p.images.card, ...p.images.gallery])].filter(Boolean).slice(0, 5).map((src) => abs(src)),
    })),
  ];
}
