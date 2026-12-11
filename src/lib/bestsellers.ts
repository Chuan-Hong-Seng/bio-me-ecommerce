/*
 * Best-selling products, ranked by units sold on paid orders that weren't cancelled.
 * Cached for an hour so the home page stays fast; sales don't need to show instantly.
 */
import { cacheLife, cacheTag } from "next/cache";
import { getPool } from "./db";
import type { Product } from "./products";

/** Units sold per product slug. */
async function unitsSold(): Promise<Record<string, number>> {
  "use cache";
  cacheTag("bestsellers");
  cacheLife("hours");
  try {
    const { rows } = await getPool().query(
      `SELECT i.product_slug, sum(i.quantity)::int AS sold
         FROM customer_order_item i JOIN customer_order o ON o.id = i.order_id
        WHERE o.payment_status = 'paid' AND o.status <> 'cancelled'
        GROUP BY i.product_slug`,
    );
    return Object.fromEntries(rows.map((r) => [r.product_slug as string, r.sold as number]));
  } catch (e) {
    // Fall back to catalogue order rather than break the home page.
    console.error("bestsellers query failed", e);
    return {};
  }
}

/**
 * Top `limit` products by units sold. Products with equal sales (including none yet,
 * e.g. right after launch) keep their catalogue order, so the list is never empty.
 */
export async function getBestsellers(products: Product[], limit = 4): Promise<Product[]> {
  const sold = await unitsSold();
  return products
    .map((p, i) => ({ p, i, n: sold[p.slug] ?? 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.p);
}
