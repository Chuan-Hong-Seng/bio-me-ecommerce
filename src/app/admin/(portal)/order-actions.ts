"use server";

import { refresh } from "next/cache";
import type { OrderStatus } from "@/lib/account-data";
import { requireAdmin } from "@/lib/admin-data";
import { getPool } from "@/lib/db";
import { notifyOrder } from "@/lib/notifications";
import { sendOrderEmail } from "@/lib/order-emails";
import { getStripe } from "@/lib/stripe";
import { nextStatuses, statusMessage } from "@/lib/order-status";
import type { FormState } from "./catalog-actions";

const text = (f: FormData, key: string, max = 200) => String(f.get(key) ?? "").trim().slice(0, max);

async function logEvent(orderId: string, kind: string, message: string, actor: string) {
  await getPool().query("INSERT INTO order_event (order_id, kind, message, actor_name) VALUES ($1, $2, $3, $4)", [orderId, kind, message, actor]);
}

async function findOrder(number: string) {
  const { rows } = await getPool().query("SELECT id, status, payment_status, payment_method FROM customer_order WHERE order_number = $1", [number]);
  return rows[0] as { id: string; status: OrderStatus; payment_status: string; payment_method: string } | undefined;
}

export async function updateOrderStatus(_prev: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireAdmin("/admin/orders");
  const number = text(form, "number", 40);
  const to = text(form, "status") as OrderStatus;
  const reason = text(form, "reason", 300);
  const order = await findOrder(number);
  if (!order) return { error: "That order no longer exists." };
  if (!nextStatuses[order.status]?.includes(to)) return { error: `A ${order.status} order can't be moved to ${to}.` };

  await getPool().query("UPDATE customer_order SET status = $2, updated_at = now() WHERE id = $1", [order.id, to]);
  // Cash on delivery is collected when the parcel arrives.
  if (to === "delivered" && order.payment_status === "unpaid" && /cash/i.test(order.payment_method)) {
    await getPool().query("UPDATE customer_order SET payment_status = 'paid', paid_at = now() WHERE id = $1", [order.id]);
    await logEvent(order.id, "payment", "Cash collected on delivery", user.name);
  }
  await logEvent(order.id, "status", reason ? `${statusMessage[to]}: ${reason}` : statusMessage[to], user.name);
  // A paid order being cancelled usually needs a refund, so other staff should know.
  if (to === "shipped") await sendOrderEmail(order.id, "shipped");
  if (to === "cancelled" && order.payment_status === "paid") await notifyOrder(order.id, "order_cancelled", { detail: `by ${user.name}${reason ? `: ${reason}` : ""}` });
  refresh();
  return { ok: `${statusMessage[to]}.`, at: Date.now() };
}

export async function setPaymentStatus(_prev: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireAdmin("/admin/orders");
  const number = text(form, "number", 40);
  const to = text(form, "paymentStatus");
  const reference = text(form, "reference", 120);
  if (!["paid", "unpaid", "refunded"].includes(to)) return { error: "Unknown payment status." };
  const order = await findOrder(number);
  if (!order) return { error: "That order no longer exists." };

  await getPool().query(
    `UPDATE customer_order SET payment_status = $2, paid_at = CASE WHEN $2 = 'paid' THEN coalesce(paid_at, now()) WHEN $2 = 'unpaid' THEN NULL ELSE paid_at END,
            payment_reference = CASE WHEN $3 <> '' THEN $3 ELSE payment_reference END, updated_at = now()
      WHERE id = $1`,
    [order.id, to, reference],
  );
  const message = to === "paid" ? `Payment received${reference ? ` (ref ${reference})` : ""}` : to === "refunded" ? "Payment refunded" : "Payment marked as not received";
  await logEvent(order.id, "payment", message, user.name);
  refresh();
  return { ok: `${message}.`, at: Date.now() };
}

export async function saveOrderNote(_prev: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireAdmin("/admin/orders");
  const number = text(form, "number", 40);
  const note = text(form, "note", 2000);
  const order = await findOrder(number);
  if (!order) return { error: "That order no longer exists." };
  await getPool().query("UPDATE customer_order SET admin_note = $2, updated_at = now() WHERE id = $1", [order.id, note]);
  await logEvent(order.id, "note", note ? "Staff note updated" : "Staff note cleared", user.name);
  refresh();
  return { ok: "Note saved.", at: Date.now() };
}

/** Refunds the whole payment through Stripe and marks the order refunded. */
export async function refundOrder(_prev: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireAdmin("/admin/orders");
  const number = text(form, "number", 40);
  const { rows } = await getPool().query("SELECT id, stripe_payment_intent, payment_status FROM customer_order WHERE order_number = $1", [number]);
  const order = rows[0] as { id: string; stripe_payment_intent: string | null; payment_status: string } | undefined;
  if (!order) return { error: "That order no longer exists." };
  if (order.payment_status !== "paid" || !order.stripe_payment_intent) return { error: "Only paid Stripe orders can be refunded here." };
  try {
    await getStripe().refunds.create({ payment_intent: order.stripe_payment_intent, metadata: { order_number: number } });
  } catch (e) {
    const err = e as { code?: string; message?: string };
    // Already refunded in the Stripe dashboard: just bring the order in line.
    if (err.code !== "charge_already_refunded") return { error: `Refund failed: ${err.message ?? "Stripe refused the refund."}` };
  }
  await getPool().query("UPDATE customer_order SET payment_status = 'refunded', updated_at = now() WHERE id = $1", [order.id]);
  await logEvent(order.id, "payment", "Payment refunded through Stripe", user.name);
  await notifyOrder(order.id, "refunded", { detail: `by ${user.name}` });
  refresh();
  return { ok: "Refund sent. Stripe returns the money to the shopper in 5–10 business days.", at: Date.now() };
}
