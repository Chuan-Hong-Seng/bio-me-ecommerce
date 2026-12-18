import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteOrigin } from "@/lib/site-url";

/** Lets search engines crawl the shop, but not private or per-shopper pages. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const origin = siteOrigin();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/account", "/api/", "/cart", "/checkout", "/orders/", "/wishlist", "/sign-in", "/sign-up", "/email-preview"],
    },
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
