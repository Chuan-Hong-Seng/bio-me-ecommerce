/*
 * Account data stored in Postgres: wishlist and order history.
 * Server-only (imports the database pool).
 */
import { getPool } from "./db";

export async function getWishlist(userId: string): Promise<string[]> {
  const { rows } = await getPool().query<{ product_slug: string }>(
    "SELECT product_slug FROM wishlist_item WHERE user_id = $1 ORDER BY created_at DESC",
    [userId],
  );
  return rows.map((r) => r.product_slug);
}

export async function addToWishlist(userId: string, slug: string) {
  await getPool().query("INSERT INTO wishlist_item (user_id, product_slug) VALUES ($1, $2) ON CONFLICT DO NOTHING", [userId, slug]);
}

export async function removeFromWishlist(userId: string, slug: string) {
  await getPool().query("DELETE FROM wishlist_item WHERE user_id = $1 AND product_slug = $2", [userId, slug]);
}

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";

export type Order = {
  number: string;
  status: OrderStatus;
  paymentMethod: string;
  total: number;
  discount: number;
  currency: string;
  createdAt: string;
  items: { slug: string; name: string; quantity: number; unitPrice: number }[];
};

export async function getOrders(userId: string): Promise<Order[]> {
  const { rows } = await getPool().query(
    `SELECT o.order_number, o.status, o.payment_method, o.total, o.discount, o.currency, o.created_at,
            COALESCE(json_agg(json_build_object('slug', i.product_slug, 'name', i.name, 'quantity', i.quantity, 'unitPrice', i.unit_price))
                     FILTER (WHERE i.order_id IS NOT NULL), '[]') AS items
       FROM customer_order o
       LEFT JOIN customer_order_item i ON i.order_id = o.id
      WHERE o.user_id = $1
      GROUP BY o.id
      ORDER BY o.created_at DESC`,
    [userId],
  );
  return rows.map((r) => ({
    number: r.order_number,
    status: r.status,
    paymentMethod: r.payment_method,
    total: Number(r.total),
    discount: Number(r.discount),
    currency: r.currency,
    createdAt: new Date(r.created_at).toISOString(),
    items: (r.items as { slug: string; name: string; quantity: number; unitPrice: string }[]).map((i) => ({ ...i, unitPrice: Number(i.unitPrice) })),
  }));
}
