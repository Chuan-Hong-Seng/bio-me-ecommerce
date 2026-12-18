import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getPool } from "./db";
import { emailSocialLinks, escapeEmailHtml } from "./email-social";
import { galleryImages } from "./gallery-images";
import { siteOrigin } from "./site-url";
import { formatPrice, support } from "./store-config";

type Kind = "confirmed" | "shipped";

const subjects: Record<Kind, (n: string) => string> = {
  confirmed: (n) => `Your BioMe order ${n} is confirmed`,
  shipped: (n) => `Your BioMe order ${n} is on its way`,
};

type OrderRow = {
  order_number: string;
  total: string;
  email: string | null;
  name: string | null;
  user_id: string | null;
  guest_token: string | null;
  items: { name: string; quantity: number; images: string[] | null }[];
};

export async function loadOrder(orderId: string) {
  const { rows } = await getPool().query(
    `SELECT o.order_number, o.total, o.user_id, o.guest_token,
            COALESCE(u.email, o.guest_email) AS email,
            COALESCE(NULLIF(o.shipping->>'name', ''), u.name) AS name,
            COALESCE(json_agg(json_build_object('name', i.name, 'quantity', i.quantity, 'images', p.images) ORDER BY i.name)
                     FILTER (WHERE i.order_id IS NOT NULL), '[]') AS items
       FROM customer_order o
       LEFT JOIN "user" u ON u.id = o.user_id
       LEFT JOIN customer_order_item i ON i.order_id = o.id
       LEFT JOIN product p ON p.slug = i.product_slug
      WHERE o.id = $1
      GROUP BY o.id, u.email, u.name`,
    [orderId],
  );
  return rows[0] as OrderRow | undefined;
}

const absolute = (origin: string, url: string) => (/^https?:\/\//.test(url) ? url : `${origin}${url.startsWith("/") ? "" : "/"}${url}`);

/** Renders an order email from the HTML templates in /emails. */
export async function renderOrderEmail(order: OrderRow, kind: Kind) {
  const origin = siteOrigin();
  const directory = join(process.cwd(), "emails");
  const [template, row] = await Promise.all([readFile(join(directory, `order-${kind}.html`), "utf8"), readFile(join(directory, "order-item-row.html"), "utf8")]);
  const orderUrl = order.user_id ? `${origin}/account/orders/${order.order_number}` : `${origin}/orders/${order.order_number}?t=${order.guest_token}`;

  const items = order.items
    .map((i) => {
      const image = galleryImages(i.images ?? [])[0];
      return row.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
        escapeEmailHtml(key === "image_url" ? (image ? absolute(origin, image) : `${origin}/images/brand/mark.png`) : key === "product_name" ? i.name : key === "quantity" ? String(i.quantity) : ""),
      );
    })
    .join("");

  const values: Record<string, string> = {
    site_url: origin,
    first_name: order.name?.trim().split(/\s+/)[0] || "there",
    order_number: order.order_number,
    order_total: formatPrice(Number(order.total)),
    order_url: orderUrl,
    support_url: process.env.EMAIL_SUPPORT_URL || `mailto:${support.email}`,
  };
  const html = template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    key === "order_items_html" ? items : key === "social_links_html" ? emailSocialLinks(origin) : escapeEmailHtml(values[key] ?? ""),
  );
  const contactLine = `Questions? Email ${support.email} or WhatsApp ${support.whatsappDisplay} (${support.hours.toLowerCase()}).`;
  const lines = order.items.map((i) => `- ${i.name} × ${i.quantity}`).join("\n");
  const text =
    kind === "confirmed"
      ? `Hi ${values.first_name},\n\nThanks for your order. Order ${order.order_number} (${values.order_total}) is confirmed and we're preparing it now.\n\n${lines}\n\nView your order: ${orderUrl}\n\n${contactLine}\n\nBioMe Wellness`
      : `Hi ${values.first_name},\n\nGood news: order ${order.order_number} is on its way.\n\n${lines}\n\nTrack your order: ${orderUrl}\n\n${contactLine}\n\nBioMe Wellness`;
  return { subject: subjects[kind](order.order_number), html, text };
}

/**
 * Emails the shopper about their order. Never throws: a mail problem must not undo a payment
 * or a status change. Resend's idempotency key stops repeat webhooks sending twice.
 */
export async function sendOrderEmail(orderId: string, kind: Kind) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return;
  try {
    const order = await loadOrder(orderId);
    if (!order?.email) return;
    const { subject, html, text } = await renderOrderEmail(order, kind);
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `order-${orderId}-${kind}` },
      body: JSON.stringify({ from, to: [order.email], subject, html, text, reply_to: process.env.EMAIL_REPLY_TO || support.email }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) console.error(`Order email ${kind} for ${order.order_number} failed: ${response.status} ${await response.text()}`);
  } catch (e) {
    console.error(`Order email ${kind} for order ${orderId} failed:`, e);
  }
}
