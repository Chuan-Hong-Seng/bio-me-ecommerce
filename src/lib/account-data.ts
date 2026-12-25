/*
 * Account data stored in Postgres: wishlist and order history.
 * Server-only (imports the database pool).
 */
import { getPool } from "./db";
import { galleryImages } from "./gallery-images";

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
  items: { slug: string; name: string; quantity: number; unitPrice: number; image: string | null; available: boolean; inStock: boolean }[];
};

export async function getOrders(userId: string): Promise<Order[]> {
  const { rows } = await getPool().query(
    `SELECT o.order_number, o.status, o.payment_method, o.total, o.discount, o.currency, o.created_at,
            COALESCE(json_agg(json_build_object('slug', i.product_slug, 'name', i.name, 'quantity', i.quantity, 'unitPrice', i.unit_price,
                                       'images', p.images, 'available', p.status = 'active', 'inStock', p.in_stock))
                     FILTER (WHERE i.order_id IS NOT NULL), '[]') AS items
       FROM customer_order o
       LEFT JOIN customer_order_item i ON i.order_id = o.id
       LEFT JOIN product p ON p.slug = i.product_slug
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
    items: (r.items as { slug: string; name: string; quantity: number; unitPrice: string; images: string[] | null; available: boolean | null; inStock: boolean | null }[]).map(({ images, ...i }) => ({
      ...i,
      unitPrice: Number(i.unitPrice),
      // The product may since have been deleted; the order keeps its name and price.
      image: images ? (galleryImages(images)[0] ?? null) : null,
      available: i.available === true,
      inStock: i.inStock === true,
    })),
  }));
}

export type OrderDetail = Order & {
  paymentStatus: "unpaid" | "paid" | "refunded";
  paidAt: string | null;
  promoCode: string | null;
  subtotal: number;
  deliveryFee: number;
  shipping: { title?: string; name: string; phone: string; address: string; unit?: string; postalCode: string; city?: string; country?: string };
  card: { brand?: string; last4?: string; type?: string; receiptUrl?: string } | null;
  /** When the order reached each status, from the order's history. */
  reached: Partial<Record<OrderStatus, string>>;
};

/** One order of this shopper, or null when it isn't theirs. */
export function getOrder(userId: string, number: string) {
  return findOrder("o.user_id = $1", userId, number);
}

/** A guest's order, reached with the secret token from their tracking link. */
export function getGuestOrder(token: string, number: string) {
  if (!/^[\w-]{20,64}$/.test(token)) return Promise.resolve(null);
  return findOrder("o.guest_token = $1", token, number);
}

async function findOrder(owner: string, key: string, number: string): Promise<OrderDetail | null> {
  const { rows } = await getPool().query(
    `SELECT o.id, o.order_number, o.status, o.payment_method, o.payment_status, o.paid_at, o.promo_code, o.subtotal, o.discount,
            o.delivery_fee, o.total, o.currency, o.shipping, o.payment_details, o.created_at,
            COALESCE(json_agg(json_build_object('slug', i.product_slug, 'name', i.name, 'quantity', i.quantity, 'unitPrice', i.unit_price,
                                       'images', p.images, 'available', p.status = 'active', 'inStock', p.in_stock))
                     FILTER (WHERE i.order_id IS NOT NULL), '[]') AS items,
            (SELECT COALESCE(json_agg(json_build_object('message', e.message, 'at', e.created_at) ORDER BY e.created_at), '[]')
               FROM order_event e WHERE e.order_id = o.id AND e.kind = 'status') AS events
       FROM customer_order o
       LEFT JOIN customer_order_item i ON i.order_id = o.id
       LEFT JOIN product p ON p.slug = i.product_slug
      WHERE ${owner} AND o.order_number = $2
      GROUP BY o.id`,
    [key, number],
  );
  const r = rows[0];
  if (!r) return null;

  // Staff messages read "Order marked as shipped" or "Order cancelled: reason"; keep only the time.
  const markers: [OrderStatus, string][] = [
    ["confirmed", "Order confirmed"],
    ["shipped", "Order marked as shipped"],
    ["delivered", "Order marked as delivered"],
    ["cancelled", "Order cancelled"],
  ];
  const reached: Partial<Record<OrderStatus, string>> = { pending: new Date(r.created_at).toISOString() };
  if (r.paid_at) reached.confirmed = new Date(r.paid_at).toISOString();
  for (const e of r.events as { message: string; at: string }[]) {
    const hit = markers.find(([, m]) => e.message.startsWith(m));
    if (hit) reached[hit[0]] = new Date(e.at).toISOString();
  }

  const d = r.payment_details as OrderDetail["card"];
  return {
    number: r.order_number,
    status: r.status,
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    paidAt: r.paid_at ? new Date(r.paid_at).toISOString() : null,
    promoCode: r.promo_code,
    subtotal: Number(r.subtotal),
    discount: Number(r.discount),
    deliveryFee: Number(r.delivery_fee),
    total: Number(r.total),
    currency: r.currency,
    shipping: r.shipping,
    card: d ? { brand: d.brand, last4: d.last4, type: d.type, receiptUrl: d.receiptUrl } : null,
    createdAt: new Date(r.created_at).toISOString(),
    reached,
    items: (r.items as { slug: string; name: string; quantity: number; unitPrice: string; images: string[] | null; available: boolean | null; inStock: boolean | null }[]).map(({ images, ...i }) => ({
      ...i,
      unitPrice: Number(i.unitPrice),
      image: images ? (galleryImages(images)[0] ?? null) : null,
      available: i.available === true,
      inStock: i.inStock === true,
    })),
  };
}
