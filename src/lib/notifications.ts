/*
 * Admin notifications: order and payment events staff should act on.
 * Server-only. Creating a notification never throws, so it can't break checkout
 * or a Stripe webhook.
 */
import { getPool } from "./db";
import { formatPrice } from "./store-config";

export type NotificationKind = "new_order" | "payment_failed" | "refunded" | "dispute" | "order_waiting" | "order_cancelled" | "certificate_request";
type OrderKind = Exclude<NotificationKind, "certificate_request">;

export type AdminNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string | null;
  createdAt: string;
  read: boolean;
};

/** Paid orders not shipped after this many hours get a reminder. */
export const WAITING_HOURS = 24;

type NewNotification = { kind: NotificationKind; title: string; body?: string; href?: string | null; orderId?: string | null; dedupeKey?: string | null };

export async function notifyAdmins(n: NewNotification) {
  try {
    await getPool().query(
      `INSERT INTO admin_notification (kind, title, body, href, order_id, dedupe_key)
       VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (dedupe_key) DO NOTHING`,
      [n.kind, n.title, n.body ?? "", n.href ?? null, n.orderId ?? null, n.dedupeKey ?? null],
    );
  } catch (e) {
    console.error("notifyAdmins", n.kind, e);
  }
}

const orderHref = (number: string) => `/admin/orders/${encodeURIComponent(number)}`;

/** Notification for an order, built from what's in the database. */
export async function notifyOrder(orderId: string, kind: OrderKind, opts: { dedupeKey?: string; detail?: string } = {}) {
  try {
    const { rows } = await getPool().query(
      `SELECT o.order_number, o.total::float AS total, o.shipping->>'name' AS name,
              (SELECT coalesce(sum(quantity), 0)::int FROM customer_order_item i WHERE i.order_id = o.id) AS items
         FROM customer_order o WHERE o.id = $1`,
      [orderId],
    );
    const o = rows[0] as { order_number: string; total: number; name: string | null; items: number } | undefined;
    if (!o) return;
    const who = o.name?.trim() || "A customer";
    const amount = formatPrice(o.total);
    const copy: Record<OrderKind, { title: string; body: string }> = {
      new_order: { title: `New order ${o.order_number}`, body: `${who} · ${amount} · ${o.items} item${o.items === 1 ? "" : "s"}` },
      payment_failed: { title: `Payment failed for ${o.order_number}`, body: `${who}'s ${amount} payment didn't go through.` },
      refunded: { title: `Order ${o.order_number} refunded`, body: `${amount} returned to ${who}${opts.detail ? ` · ${opts.detail}` : ""}.` },
      dispute: { title: `Dispute opened on ${o.order_number}`, body: `${who} disputed ${amount}. Respond in Stripe before the deadline.` },
      order_waiting: { title: `${o.order_number} is waiting to ship`, body: `Paid over ${WAITING_HOURS} hours ago and not shipped yet.` },
      order_cancelled: { title: `Order ${o.order_number} cancelled`, body: `${amount} · ${who}${opts.detail ? ` · ${opts.detail}` : ""}` },
    };
    await notifyAdmins({ kind, ...copy[kind], href: orderHref(o.order_number), orderId, dedupeKey: opts.dedupeKey ?? `${kind}:${orderId}` });
  } catch (e) {
    console.error("notifyOrder", kind, e);
  }
}

/** Adds a reminder for each paid order that has waited too long to ship. Cheap and safe to repeat. */
export async function checkWaitingOrders() {
  const { rows } = await getPool().query(
    `SELECT id FROM customer_order
      WHERE status = 'confirmed' AND payment_status = 'paid' AND paid_at < now() - make_interval(hours => $1)
        AND NOT EXISTS (SELECT 1 FROM admin_notification n WHERE n.dedupe_key = 'order_waiting:' || customer_order.id)
      LIMIT 20`,
    [WAITING_HOURS],
  );
  for (const r of rows) await notifyOrder(String(r.id), "order_waiting");
}

/** Latest notifications with this admin's read state, and the unread count. */
export async function listNotifications(userId: string, limit = 30): Promise<{ items: AdminNotification[]; unread: number }> {
  const pool = getPool();
  const [list, count] = await Promise.all([
    pool.query(
      `SELECT n.id, n.kind, n.title, n.body, n.href, n.created_at, (r.user_id IS NOT NULL) AS read
         FROM admin_notification n
         LEFT JOIN admin_notification_read r ON r.notification_id = n.id AND r.user_id = $1
        ORDER BY n.created_at DESC, n.id DESC LIMIT $2`,
      [userId, limit],
    ),
    pool.query(
      `SELECT count(*)::int AS n FROM admin_notification n
        WHERE NOT EXISTS (SELECT 1 FROM admin_notification_read r WHERE r.notification_id = n.id AND r.user_id = $1)`,
      [userId],
    ),
  ]);
  return {
    items: list.rows.map((r) => ({
      id: String(r.id),
      kind: r.kind,
      title: r.title,
      body: r.body,
      href: r.href,
      createdAt: new Date(r.created_at).toISOString(),
      read: r.read,
    })),
    unread: count.rows[0].n,
  };
}

export async function markNotificationsRead(userId: string, ids: string[] | "all") {
  if (ids === "all") {
    await getPool().query(
      `INSERT INTO admin_notification_read (notification_id, user_id)
       SELECT n.id, $1 FROM admin_notification n ON CONFLICT DO NOTHING`,
      [userId],
    );
    return;
  }
  const clean = ids.filter((id) => /^\d+$/.test(id));
  if (!clean.length) return;
  await getPool().query(
    `INSERT INTO admin_notification_read (notification_id, user_id)
     SELECT n.id, $1 FROM admin_notification n WHERE n.id = ANY ($2::bigint[]) ON CONFLICT DO NOTHING`,
    [userId, clean],
  );
}
