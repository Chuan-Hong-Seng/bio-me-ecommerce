/*
 * Orders for the admin portal. Server-only.
 * Callers must check the admin role first (see requireAdmin).
 */
import type { OrderStatus } from "./account-data";
import { getPool } from "./db";
import { galleryImages } from "./gallery-images";

export type PaymentStatus = "unpaid" | "paid" | "refunded";

export type OrderRow = {
  number: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  total: number;
  itemCount: number;
  firstItem: string;
  /** First photo of up to three products in the order, most-bought first. */
  thumbs: string[];
  /** Card brand and last four digits, when Stripe reported them. */
  card: { brand: string; last4: string } | null;
  createdAt: string;
  /** id is null for a guest checkout. */
  customer: { id: string | null; name: string; email: string; image: string | null };
};

export type OrderFilters = { q?: string; status?: string; payment?: string; paid?: string; range?: string; sort?: string; page?: number };

export const orderSorts: Record<string, { label: string; sql: string }> = {
  newest: { label: "Newest first", sql: "created_at DESC, id DESC" },
  oldest: { label: "Oldest first", sql: "created_at, id" },
  "total-desc": { label: "Total: high to low", sql: "total DESC, created_at DESC" },
  "total-asc": { label: "Total: low to high", sql: "total, created_at DESC" },
};

export const orderRanges: Record<string, { label: string; days: number }> = {
  today: { label: "Today", days: 1 },
  "7d": { label: "Last 7 days", days: 7 },
  "30d": { label: "Last 30 days", days: 30 },
  "90d": { label: "Last 90 days", days: 90 },
};

export const ordersPerPage = 10;

const baseSql = `
  SELECT o.id, o.order_number, o.status, o.payment_method, o.payment_status, o.total::float AS total, o.created_at, o.shipping,
         u.id AS user_id, COALESCE(u.name, o.shipping->>'name', 'Guest') AS user_name, COALESCE(u.email, o.guest_email) AS user_email, u.image AS user_image,
         (SELECT coalesce(sum(quantity), 0)::int FROM customer_order_item i WHERE i.order_id = o.id) AS item_count,
         (SELECT name FROM customer_order_item i WHERE i.order_id = o.id ORDER BY quantity DESC, name LIMIT 1) AS first_item,
         (SELECT coalesce(json_agg(p.images ORDER BY i.quantity DESC, i.name), '[]') FROM customer_order_item i JOIN product p ON p.slug = i.product_slug WHERE i.order_id = o.id) AS item_images,
         o.payment_details->>'brand' AS card_brand, o.payment_details->>'last4' AS card_last4
    FROM customer_order o LEFT JOIN "user" u ON u.id = o.user_id`;

const toRow = (r: Record<string, unknown>): OrderRow => ({
  number: r.order_number as string,
  status: r.status as OrderStatus,
  paymentMethod: r.payment_method as string,
  paymentStatus: r.payment_status as PaymentStatus,
  total: Number(r.total),
  itemCount: Number(r.item_count),
  firstItem: (r.first_item as string) ?? "",
  thumbs: ((r.item_images as (string[] | null)[]) ?? [])
    .map((imgs) => (imgs ? galleryImages(imgs)[0] : undefined))
    .filter((u): u is string => !!u)
    .slice(0, 3),
  card: r.card_last4 ? { brand: (r.card_brand as string) || "Card", last4: r.card_last4 as string } : null,
  createdAt: new Date(r.created_at as string).toISOString(),
  customer: { id: r.user_id ? String(r.user_id) : null, name: (r.user_name as string) || "", email: r.user_email as string, image: (r.user_image as string) ?? null },
});

/** One page of orders matching the list filters, with counts per status, in one round trip. */
export async function searchOrders(f: OrderFilters) {
  const where: string[] = [];
  const args: unknown[] = [];
  const arg = (v: unknown) => {
    args.push(v);
    return `$${args.length}`;
  };

  const q = f.q?.trim();
  if (q) {
    const like = arg(`%${q.replace(/[\\%_]/g, "\\$&")}%`);
    where.push(`(order_number ILIKE ${like} OR user_name ILIKE ${like} OR user_email ILIKE ${like} OR shipping->>'phone' ILIKE ${like} OR shipping->>'name' ILIKE ${like})`);
  }
  if (f.payment) where.push(`payment_method = ${arg(f.payment)}`);
  if (f.paid === "paid" || f.paid === "unpaid" || f.paid === "refunded") where.push(`payment_status = ${arg(f.paid)}`);
  const range = orderRanges[f.range ?? ""];
  // "Today" means since midnight in Singapore; the others count back whole days.
  if (range) where.push(range.days === 1 ? `created_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Singapore') AT TIME ZONE 'Asia/Singapore'` : `created_at >= now() - interval '${range.days} days'`);

  // Status tab counts use every filter except the status itself.
  const tabWhere = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const statusOk = ["pending", "confirmed", "shipped", "delivered", "cancelled"].includes(f.status ?? "");
  const listWhere = statusOk ? `${tabWhere ? `${tabWhere} AND` : "WHERE"} status = ${arg(f.status)}` : tabWhere;
  const order = (orderSorts[f.sort ?? ""] ?? orderSorts.newest).sql;

  const run = async (page: number) => {
    const { rows } = await getPool().query(
      `WITH base AS (${baseSql}),
            tabbed AS (SELECT * FROM base ${tabWhere}),
            matched AS (SELECT *, row_number() OVER (ORDER BY ${order}) AS rn FROM base ${listWhere})
       SELECT (SELECT json_object_agg(status, n) FROM (SELECT status, count(*)::int AS n FROM tabbed GROUP BY status) s) AS counts,
              (SELECT count(*)::int FROM tabbed) AS tab_total,
              (SELECT count(*)::int FROM matched) AS matching,
              (SELECT coalesce(sum(total), 0)::float FROM matched WHERE status <> 'cancelled') AS matching_value,
              (SELECT coalesce(json_agg(m ORDER BY m.rn), '[]') FROM matched m
                WHERE m.rn > ${(page - 1) * ordersPerPage} AND m.rn <= ${page * ordersPerPage}) AS rows`,
      args,
    );
    return rows[0] as { counts: Record<string, number> | null; tab_total: number; matching: number; matching_value: number; rows: Record<string, unknown>[] };
  };

  let page = Math.max(1, f.page ?? 1);
  let result = await run(page);
  const pageCount = Math.max(1, Math.ceil(result.matching / ordersPerPage));
  if (page > pageCount) {
    page = pageCount;
    result = await run(page);
  }
  return {
    orders: result.rows.map(toRow),
    counts: result.counts ?? {},
    tabTotal: result.tab_total,
    matching: result.matching,
    matchingValue: result.matching_value,
    page,
    pageCount,
  };
}

/** Payment methods that appear on orders, for the filter. */
export async function listPaymentMethods(): Promise<string[]> {
  const { rows } = await getPool().query("SELECT DISTINCT payment_method FROM customer_order ORDER BY 1");
  return rows.map((r) => r.payment_method as string);
}

export type OrderEvent = { id: string; kind: string; message: string; actor: string | null; at: string };

export type OrderDetail = OrderRow & {
  id: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  promoCode: string | null;
  paidAt: string | null;
  paymentReference: string;
  paymentProofUrl: string | null;
  stripePaymentIntent: string | null;
  paymentDetails: { type: string | null; brand: string | null; last4: string | null; wallet: string | null; receiptUrl: string | null } | null;
  adminNote: string;
  updatedAt: string;
  shipping: { title?: string; name?: string; phone?: string; address?: string; unit?: string; postalCode?: string; city?: string; country?: string };
  items: { slug: string; name: string; quantity: number; unitPrice: number; image: string | null; productId: string | null }[];
  events: OrderEvent[];
  customerOrders: number;
};

/** One order with items, customer and timeline, or null. */
export async function getOrder(number: string): Promise<OrderDetail | null> {
  const { rows } = await getPool().query(
    `WITH base AS (${baseSql} WHERE o.order_number = $1)
     SELECT b.*, o.subtotal::float AS subtotal, o.discount::float AS discount, o.delivery_fee::float AS delivery_fee, o.promo_code,
            o.paid_at, o.payment_reference, o.payment_proof_url, o.admin_note, o.updated_at, o.stripe_payment_intent, o.payment_details,
            (SELECT count(*)::int FROM customer_order x
               WHERE x.user_id = o.user_id OR (o.user_id IS NULL AND lower(x.guest_email) = lower(o.guest_email))) AS customer_orders,
            (SELECT coalesce(json_agg(json_build_object('slug', i.product_slug, 'name', i.name, 'quantity', i.quantity,
                                                        'unitPrice', i.unit_price::float, 'image', p.images->>0, 'productId', p.id::text)
                                      ORDER BY i.name), '[]')
               FROM customer_order_item i LEFT JOIN product p ON p.slug = i.product_slug WHERE i.order_id = o.id) AS items,
            (SELECT coalesce(json_agg(json_build_object('id', e.id::text, 'kind', e.kind, 'message', e.message,
                                                        'actor', e.actor_name, 'at', e.created_at) ORDER BY e.created_at DESC, e.id DESC), '[]')
               FROM order_event e WHERE e.order_id = o.id) AS events
       FROM base b JOIN customer_order o ON o.id = b.id`,
    [number],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    ...toRow(r),
    id: String(r.id),
    subtotal: r.subtotal,
    discount: r.discount,
    deliveryFee: r.delivery_fee,
    promoCode: r.promo_code ?? null,
    paidAt: r.paid_at ? new Date(r.paid_at).toISOString() : null,
    paymentReference: r.payment_reference ?? "",
    paymentProofUrl: r.payment_proof_url ?? null,
    stripePaymentIntent: r.stripe_payment_intent ?? null,
    paymentDetails: r.payment_details ?? null,
    adminNote: r.admin_note ?? "",
    updatedAt: new Date(r.updated_at).toISOString(),
    shipping: r.shipping ?? {},
    items: r.items,
    events: (r.events as OrderEvent[]).map((e) => ({ ...e, at: new Date(e.at).toISOString() })),
    customerOrders: r.customer_orders,
  };
}
