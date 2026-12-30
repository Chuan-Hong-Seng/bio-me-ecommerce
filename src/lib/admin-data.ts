/*
 * Data for the admin portal. Server-only (imports the database pool).
 * Callers must check the admin role first (see requireAdmin).
 */
import { redirect } from "next/navigation";
import { getSession, isAdmin } from "./auth";
import type { OrderStatus } from "./account-data";
import { getPool } from "./db";
import { galleryImages } from "./gallery-images";
import { listPromos } from "./promo-data";
import { parseSale } from "./promotions";

export const orderStatuses: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

/** Days shown in the revenue chart. */
export const CHART_DAYS = 30;

/** The signed-in admin, or a redirect to the admin sign-in page. */
export async function requireAdmin(next = "/admin") {
  const session = await getSession();
  if (!session) redirect(`/admin/sign-in?next=${encodeURIComponent(next)}`);
  if (!isAdmin(session)) redirect("/admin/sign-in?error=not-admin");
  return session;
}

export type AdminOrder = {
  number: string;
  status: OrderStatus;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  promoCode: string | null;
  createdAt: string;
  /** id is null for a guest checkout. */
  customer: { id: string | null; name: string; email: string; image: string | null };
  shipping: { title?: string; name?: string; phone?: string; address?: string; unit?: string; postalCode?: string; city?: string; country?: string };
  items: { slug: string; name: string; quantity: number; unitPrice: number }[];
};

const orderSelect = `
  SELECT o.order_number, o.status, o.payment_method, o.subtotal, o.discount, o.delivery_fee, o.total, o.promo_code,
         o.created_at, o.shipping, u.id AS user_id, COALESCE(u.name, o.shipping->>'name', 'Guest') AS user_name, COALESCE(u.email, o.guest_email) AS user_email, u.image AS user_image,
         COALESCE(json_agg(json_build_object('slug', i.product_slug, 'name', i.name, 'quantity', i.quantity, 'unitPrice', i.unit_price))
                  FILTER (WHERE i.order_id IS NOT NULL), '[]') AS items
    FROM customer_order o
    LEFT JOIN "user" u ON u.id = o.user_id
    LEFT JOIN customer_order_item i ON i.order_id = o.id`;

type Row = Record<string, unknown>;
const toOrder = (r: Row): AdminOrder => ({
  number: r.order_number as string,
  status: r.status as OrderStatus,
  paymentMethod: r.payment_method as string,
  subtotal: Number(r.subtotal),
  discount: Number(r.discount),
  deliveryFee: Number(r.delivery_fee),
  total: Number(r.total),
  promoCode: (r.promo_code as string) ?? null,
  createdAt: new Date(r.created_at as string).toISOString(),
  customer: { id: (r.user_id as string | null) ?? null, name: r.user_name as string, email: r.user_email as string, image: (r.user_image as string | null) ?? null },
  shipping: (r.shipping as AdminOrder["shipping"]) ?? {},
  items: (r.items as { slug: string; name: string; quantity: number; unitPrice: string }[]).map((i) => ({ ...i, unitPrice: Number(i.unitPrice) })),
});

/** Every order one customer has placed, newest first. */
export async function listOrdersForUser(userId: string) {
  const { rows } = await getPool().query(`${orderSelect} WHERE o.user_id = $1 GROUP BY o.id, u.id ORDER BY o.created_at DESC`, [userId]);
  return rows.map(toOrder);
}

/** Paid orders only. Checkout saves an unpaid row before Stripe, and that row is not a sale. */
const paidSale = "payment_status = 'paid' AND status <> 'cancelled'";

export async function listRecentOrders(limit = 6) {
  const { rows } = await getPool().query(
    `${orderSelect} WHERE o.payment_status <> 'unpaid' GROUP BY o.id, u.id ORDER BY o.created_at DESC LIMIT $1`,
    [limit],
  );
  return rows.map(toOrder);
}

export async function getStats() {
  const { rows } = await getPool().query(`
    SELECT
      (SELECT count(*) FROM customer_order WHERE ${paidSale})::int AS orders,
      (SELECT count(*) FROM customer_order WHERE status = 'pending' AND payment_status = 'paid')::int AS pending,
      (SELECT COALESCE(sum(total), 0) FROM customer_order WHERE ${paidSale}) AS revenue,
      (SELECT COALESCE(sum(total), 0) FROM customer_order WHERE ${paidSale} AND created_at > now() - interval '30 days') AS revenue30,
      (SELECT count(*) FROM "user" WHERE COALESCE(role, 'user') <> 'admin')::int AS customers,
      (SELECT count(*) FROM "user" WHERE COALESCE(role, 'user') <> 'admin' AND "createdAt" > now() - interval '30 days')::int AS newCustomers`);
  const r = rows[0];
  return {
    orders: r.orders as number,
    pending: r.pending as number,
    revenue: Number(r.revenue),
    revenue30: Number(r.revenue30),
    customers: r.customers as number,
    newCustomers: Number(r.newcustomers),
  };
}

/** Revenue and order count per Singapore calendar day for the last CHART_DAYS days (unpaid and cancelled orders excluded). */
export async function getDailySales() {
  const { rows } = await getPool().query(
    `WITH days AS (
       SELECT generate_series((now() AT TIME ZONE 'Asia/Singapore')::date - ($1::int - 1), (now() AT TIME ZONE 'Asia/Singapore')::date, interval '1 day')::date AS day
     )
     SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
            COALESCE(sum(o.total), 0) AS revenue,
            count(o.id)::int AS orders
       FROM days d
       LEFT JOIN customer_order o
         ON (o.created_at AT TIME ZONE 'Asia/Singapore')::date = d.day AND o.payment_status = 'paid' AND o.status <> 'cancelled'
      GROUP BY d.day
      ORDER BY d.day`,
    [CHART_DAYS],
  );
  return rows.map((r) => ({ day: r.day as string, revenue: Number(r.revenue), orders: r.orders as number }));
}

/** Number of paid or refunded orders in each status (every status listed, zero included). Unpaid checkouts are left out. */
export async function getStatusCounts() {
  const { rows } = await getPool().query("SELECT status, count(*)::int AS n FROM customer_order WHERE payment_status <> 'unpaid' GROUP BY status");
  const by = new Map(rows.map((r) => [r.status as string, r.n as number]));
  return orderStatuses.map((status) => ({ status, orders: by.get(status) ?? 0 }));
}

/** Every product (draft or active) with its category, for dashboard charts. */
export async function getAdminCatalog() {
  const [{ rows: products }, { rows: goals }] = await Promise.all([
    getPool().query(
      `SELECT p.id, p.slug, p.name, p.price::float AS price, p.images, p.sale_percent, p.sale_label, p.sale_ends_on, c.slug AS goal
         FROM product p LEFT JOIN category c ON c.id = p.category_id ORDER BY p.created_at, p.id`,
    ),
    getPool().query("SELECT slug AS id, name AS label FROM category ORDER BY sort_order, name"),
  ]);
  return {
    products: products.map((p) => ({
      id: String(p.id),
      slug: p.slug as string,
      name: p.name as string,
      price: p.price as number | null,
      sale: parseSale(p.sale_percent, p.sale_label, p.sale_ends_on),
      image: Array.isArray(p.images) ? (galleryImages(p.images as string[])[0] ?? null) : null,
      goal: (p.goal as string | null) ?? null,
    })),
    goals: goals as { id: string; label: string }[],
  };
}

type AdminCatalog = Awaited<ReturnType<typeof getAdminCatalog>>;

/** Revenue and units per product (every product listed, best first; unpaid and cancelled orders excluded). */
export async function getProductSales({ products }: AdminCatalog) {
  const { rows } = await getPool().query(
    `SELECT i.product_slug AS slug, sum(i.quantity)::int AS units, sum(i.quantity * i.unit_price) AS revenue
       FROM customer_order_item i
       JOIN customer_order o ON o.id = i.order_id
      WHERE o.payment_status = 'paid' AND o.status <> 'cancelled'
      GROUP BY i.product_slug`,
  );
  const by = new Map(rows.map((r) => [r.slug as string, { units: r.units as number, revenue: Number(r.revenue) }]));
  return products
    .map((p) => ({ id: p.id, slug: p.slug, name: p.name, goal: p.goal, image: p.image, units: by.get(p.slug)?.units ?? 0, revenue: by.get(p.slug)?.revenue ?? 0 }))
    .sort((a, b) => b.revenue - a.revenue);
}

/** Product revenue rolled up to the shop's wellness goals. */
export function salesByGoal(sales: Awaited<ReturnType<typeof getProductSales>>, { goals }: AdminCatalog) {
  return goals
    .map((g) => {
      const rows = sales.filter((s) => s.goal === g.id);
      return { goal: g.label, revenue: rows.reduce((t, r) => t + r.revenue, 0), units: rows.reduce((t, r) => t + r.units, 0) };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

/** Orders and revenue per payment method used (unpaid and cancelled orders excluded). */
export async function getPaymentSplit() {
  const { rows } = await getPool().query(
    `SELECT payment_method AS method, count(*)::int AS orders, sum(total)::float AS revenue
       FROM customer_order WHERE payment_status = 'paid' AND status <> 'cancelled' GROUP BY payment_method ORDER BY orders DESC`,
  );
  return rows as { method: string; orders: number; revenue: number }[];
}

/** How many shoppers saved each product to their wishlist, most saved first. */
export async function getWishlistCounts({ products }: AdminCatalog) {
  const { rows } = await getPool().query("SELECT product_slug, count(*)::int AS saves FROM wishlist_item GROUP BY product_slug");
  const by = new Map(rows.map((r) => [r.product_slug as string, r.saves as number]));
  return products
    .map((p) => ({ id: p.id, slug: p.slug, name: p.name, image: p.image, saves: by.get(p.slug) ?? 0 }))
    .sort((a, b) => b.saves - a.saves);
}

/** Promo codes with how often each was used on a paid order (unpaid and cancelled orders excluded). */
export async function getPromoUsage() {
  const [{ promos }, { rows }] = await Promise.all([
    listPromos(),
    getPool().query(
      `SELECT upper(promo_code) AS code, count(*)::int AS orders, coalesce(sum(discount), 0)::float AS discount
         FROM customer_order
        WHERE promo_code IS NOT NULL AND payment_status = 'paid' AND status <> 'cancelled'
        GROUP BY 1`,
    ),
  ]);
  const by = new Map(rows.map((r) => [r.code as string, { orders: r.orders as number, discount: Number(r.discount) }]));
  return promos.map((p) => ({ ...p, orders: by.get(p.code)?.orders ?? 0, discount: by.get(p.code)?.discount ?? 0 }));
}

/** Customers by how they signed up: Google or email and password. */
export async function getSignupMethods() {
  const { rows } = await getPool().query(
    `SELECT count(*) FILTER (WHERE EXISTS (SELECT 1 FROM account a WHERE a."userId" = u.id AND a."providerId" = 'google'))::int AS google,
            count(*)::int AS total
       FROM "user" u WHERE COALESCE(u.role, 'user') <> 'admin'`,
  );
  const { google, total } = rows[0] as { google: number; total: number };
  return { google, email: total - google, total };
}
