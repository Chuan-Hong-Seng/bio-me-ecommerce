/*
 * Checkout on the server: re-price the cart from the database, create the order,
 * hand off to Stripe Checkout, and mark the order paid once Stripe says so.
 * Nothing the browser sends about prices is trusted.
 */
import { randomBytes } from "node:crypto";
import type Stripe from "stripe";
import { getCatalog } from "./catalog";
import { getPool } from "./db";
import { notifyOrder } from "./notifications";
import { sendOrderEmail } from "./order-emails";
import { findPromoForCart } from "./promo-data";
import { checkCode, pricing, todaySG } from "./promotions";
import { deliveryCountry } from "./countries";
import { quoteOrderDelivery, rateFor } from "./delivery-rules";
import { readDelivery } from "./delivery-settings";
import { MAX_LINE_QTY, parcelGrams } from "./parcel";
import { getStripe } from "./stripe";

export type CartLine = { slug: string; qty: number };
export type ShippingInput = { title?: string; name: string; phone: string; address: string; unit: string; city?: string; postalCode: string; country?: string };

const round2 = (n: number) => Math.round(n * 100) / 100;
const cents = (n: number) => Math.round(n * 100);

/** Prices the cart from the live catalogue, with delivery to `country`. Returns an error a shopper can act on. */
export async function priceCart(lines: CartLine[], promoInput: string, country: string) {
  const settings = await readDelivery();
  const rate = rateFor(settings, country);
  if (!rate) return { error: `Sorry, we don't deliver to ${deliveryCountry(country).name} yet.` } as const;
  const { products } = await getCatalog();
  const items = [];
  const weighed = [];
  for (const line of lines) {
    const p = products.find((x) => x.slug === line.slug);
    if (!p) return { error: "One of the products in your cart is no longer available. Please remove it and try again." } as const;
    if (!p.inStock) return { error: `${p.name} is out of stock. Please remove it to continue.` } as const;
    const { current } = pricing(p, todaySG());
    if (current === null) return { error: `${p.name} doesn't have a price yet, so it can't be ordered.` } as const;
    const qty = Math.min(MAX_LINE_QTY, Math.max(1, Math.floor(line.qty)));
    items.push({ slug: p.slug, name: p.name, image: p.images.card, qty, unitPrice: current });
    weighed.push({ product: p, qty });
  }
  if (!items.length) return { error: "Your cart is empty." } as const;

  const subtotal = round2(items.reduce((t, i) => t + i.unitPrice * i.qty, 0));
  let promo: { code: string; discount: number } | null = null;
  if (promoInput.trim()) {
    const found = await findPromoForCart(promoInput);
    if (!found.ok) return { error: found.error } as const;
    const check = checkCode(found.promo, subtotal, todaySG());
    if (!check.ok) return { error: check.error } as const;
    promo = { code: found.promo.code, discount: check.discount ?? 0 };
  }
  const discount = promo?.discount ?? 0;
  const quote = quoteOrderDelivery(country, Math.max(0, subtotal - discount), parcelGrams(weighed), settings);
  if ("error" in quote) return { error: quote.error } as const;
  const deliveryFee = quote.fee;
  const total = round2(subtotal - discount + deliveryFee);
  return { items, subtotal, promo, discount, deliveryFee, total } as const;
}

type Priced = Exclude<Awaited<ReturnType<typeof priceCart>>, { error: string }>;

/** Saves a pending order and opens a Stripe Checkout Session for it. Returns the Stripe URL. */
/** Creates the pending order and its Stripe Checkout session. A guest has no id; their order is reached by guestToken. */
export async function createOrderAndSession(user: { id: string | null; email: string }, priced: Priced, shipping: ShippingInput, origin: string) {
  const guestToken = user.id ? null : randomBytes(24).toString("base64url");
  const pool = getPool();
  const client = await pool.connect();
  let orderId: string;
  let orderNumber: string;
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `INSERT INTO customer_order (order_number, user_id, guest_email, guest_token, status, payment_method, promo_code, subtotal, discount, delivery_fee, total, shipping)
       VALUES ('BM-' || nextval('order_number_seq'), $1, $8, $9, 'pending', 'Stripe', $2, $3, $4, $5, $6, $7)
       RETURNING id, order_number`,
      [user.id, priced.promo?.code ?? null, priced.subtotal, priced.discount, priced.deliveryFee, priced.total, shipping, user.id ? null : user.email, guestToken],
    );
    orderId = String(rows[0].id);
    orderNumber = rows[0].order_number;
    for (const i of priced.items) {
      await client.query("INSERT INTO customer_order_item (order_id, product_slug, name, quantity, unit_price) VALUES ($1, $2, $3, $4, $5)", [
        orderId,
        i.slug,
        i.name,
        i.qty,
        i.unitPrice,
      ]);
    }
    await client.query("INSERT INTO order_event (order_id, kind, message) VALUES ($1, 'placed', 'Order placed, waiting for payment')", [orderId]);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  const stripe = getStripe();
  // A one-off coupon carries the promo discount so Stripe shows the same total as the cart.
  const discounts = priced.discount > 0 ? [{ coupon: (await stripe.coupons.create({ amount_off: cents(priced.discount), currency: "sgd", duration: "once", max_redemptions: 1, name: priced.promo!.code })).id }] : undefined;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    currency: "sgd",
    customer_email: user.email,
    client_reference_id: orderId,
    metadata: { order_number: orderNumber },
    payment_intent_data: { metadata: { order_number: orderNumber }, description: `BioMe order ${orderNumber}` },
    line_items: priced.items.map((i) => ({
      quantity: i.qty,
      price_data: {
        currency: "sgd",
        unit_amount: cents(i.unitPrice),
        product_data: { name: i.name, ...(i.image.startsWith("/") ? { images: [`${origin}${i.image}`] } : i.image.startsWith("https://") ? { images: [i.image] } : {}) },
      },
    })),
    ...(discounts ? { discounts } : {}),
    shipping_options: [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: shipping.country && shipping.country !== "SG" ? `Delivery to ${deliveryCountry(shipping.country).name}` : "Standard delivery",
          fixed_amount: { amount: cents(priced.deliveryFee), currency: "sgd" },
        },
      },
    ],
    // Unpaid sessions close after 30 minutes and the order is cancelled.
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout?cancelled=${orderNumber}`,
  });

  await pool.query("UPDATE customer_order SET stripe_session_id = $2 WHERE id = $1", [orderId, session.id]);
  return { url: session.url!, orderNumber };
}

/** What the shopper paid with, for the admin page and the receipt link. */
async function paymentDetails(session: Stripe.Checkout.Session) {
  const piId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (!piId) return { paymentIntent: null, details: null };
  const pi = await getStripe().paymentIntents.retrieve(piId, { expand: ["latest_charge"] });
  const charge = pi.latest_charge && typeof pi.latest_charge !== "string" ? pi.latest_charge : null;
  const pm = charge?.payment_method_details;
  const details = {
    type: pm?.type ?? null,
    brand: pm?.card?.brand ?? null,
    last4: pm?.card?.last4 ?? null,
    wallet: pm?.card?.wallet?.type ?? null,
    receiptUrl: charge?.receipt_url ?? null,
  };
  return { paymentIntent: piId, details };
}

/**
 * Brings an order in line with its Checkout Session. Safe to call many times
 * (success page and webhook both call it). Returns the order number, or null.
 */
export async function syncCheckoutSession(sessionOrId: string | Stripe.Checkout.Session) {
  const session = typeof sessionOrId === "string" ? await getStripe().checkout.sessions.retrieve(sessionOrId) : sessionOrId;
  const pool = getPool();
  const { rows } = await pool.query("SELECT id, order_number, payment_status, status FROM customer_order WHERE stripe_session_id = $1", [session.id]);
  const order = rows[0] as { id: string; order_number: string; payment_status: string; status: string } | undefined;
  if (!order) return null;

  // Only an unpaid order moves to paid; a refunded order stays refunded.
  if (session.payment_status === "paid" && order.payment_status === "unpaid") {
    const { paymentIntent, details } = await paymentDetails(session);
    // Only the first caller moves the order on; the WHERE makes this idempotent.
    const { rowCount } = await pool.query(
      `UPDATE customer_order SET payment_status = 'paid', paid_at = now(), stripe_payment_intent = $2, payment_details = $3,
              payment_reference = coalesce($2, ''), status = CASE WHEN status = 'pending' THEN 'confirmed' ELSE status END, updated_at = now()
        WHERE id = $1 AND payment_status = 'unpaid'`,
      [order.id, paymentIntent, details],
    );
    if (rowCount) {
      const how = details?.brand ? `${details.brand.toUpperCase()} •••• ${details.last4}` : details?.type === "paynow" ? "PayNow" : (details?.type ?? "Stripe");
      await pool.query("INSERT INTO order_event (order_id, kind, message, actor_name) VALUES ($1, 'payment', $2, 'Stripe')", [order.id, `Payment received (${how})`]);
      await pool.query("INSERT INTO order_event (order_id, kind, message, actor_name) VALUES ($1, 'status', 'Order confirmed', 'Stripe')", [order.id]);
      await notifyOrder(order.id, "new_order");
      await sendOrderEmail(order.id, "confirmed");
    }
  } else if (session.status === "expired" && order.payment_status === "unpaid" && order.status === "pending") {
    const { rowCount } = await pool.query("UPDATE customer_order SET status = 'cancelled', updated_at = now() WHERE id = $1 AND status = 'pending'", [order.id]);
    if (rowCount) await pool.query("INSERT INTO order_event (order_id, kind, message, actor_name) VALUES ($1, 'status', 'Order cancelled: payment not completed', 'Stripe')", [order.id]);
  }
  return order.order_number;
}

/** A delayed payment (e.g. PayNow) failed: cancel the unpaid order and tell staff. Safe to repeat. */
export async function markPaymentFailed(session: Stripe.Checkout.Session) {
  const pool = getPool();
  const { rows } = await pool.query(
    "UPDATE customer_order SET status = 'cancelled', updated_at = now() WHERE stripe_session_id = $1 AND payment_status = 'unpaid' AND status = 'pending' RETURNING id",
    [session.id],
  );
  if (!rows[0]) return;
  await pool.query("INSERT INTO order_event (order_id, kind, message, actor_name) VALUES ($1, 'payment', 'Payment failed, order cancelled', 'Stripe')", [rows[0].id]);
  await notifyOrder(String(rows[0].id), "payment_failed");
}

/** A customer disputed a charge: log it on the order and alert staff. */
export async function recordDispute(dispute: Stripe.Dispute) {
  const pi = typeof dispute.payment_intent === "string" ? dispute.payment_intent : dispute.payment_intent?.id;
  if (!pi) return;
  const pool = getPool();
  const { rows } = await pool.query("SELECT id FROM customer_order WHERE stripe_payment_intent = $1", [pi]);
  if (!rows[0]) return;
  const id = String(rows[0].id);
  const { rows: seen } = await pool.query("SELECT 1 FROM admin_notification WHERE dedupe_key = $1", [`dispute:${dispute.id}`]);
  if (seen[0]) return;
  await pool.query("INSERT INTO order_event (order_id, kind, message, actor_name) VALUES ($1, 'payment', $2, 'Stripe')", [id, `Dispute opened (${dispute.reason.replace(/_/g, " ")})`]);
  await notifyOrder(id, "dispute", { dedupeKey: `dispute:${dispute.id}` });
}

/** A refund made in the Stripe dashboard (or here) marks the order refunded. Safe to repeat. */
export async function markRefundedByPaymentIntent(paymentIntent: string) {
  const pool = getPool();
  const { rows } = await pool.query(
    "UPDATE customer_order SET payment_status = 'refunded', updated_at = now() WHERE stripe_payment_intent = $1 AND payment_status = 'paid' RETURNING id",
    [paymentIntent],
  );
  if (!rows[0]) return;
  await pool.query("INSERT INTO order_event (order_id, kind, message, actor_name) VALUES ($1, 'payment', 'Payment refunded', 'Stripe')", [rows[0].id]);
  await notifyOrder(String(rows[0].id), "refunded", { detail: "from the Stripe dashboard" });
}
