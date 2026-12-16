"use server";

import { refresh } from "next/cache";
import { getSession } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { notifyAdmins } from "@/lib/notifications";

export type RequestState = { error?: string; ok?: boolean };

/** A signed-in shopper asks to see a product's certificates. Staff are notified. */
export async function requestCertificates(_prev: RequestState, form: FormData): Promise<RequestState> {
  const session = await getSession();
  if (!session) return { error: "Please sign in to request certificates." };
  const slug = String(form.get("slug") ?? "").slice(0, 120);
  const message = String(form.get("message") ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
  const pool = getPool();
  const { rows } = await pool.query(
    "SELECT p.id, p.name FROM product p WHERE p.slug = $1 AND p.status = 'active' AND EXISTS (SELECT 1 FROM product_certificate c WHERE c.product_id = p.id)",
    [slug],
  );
  const product = rows[0] as { id: string; name: string } | undefined;
  if (!product) return { error: "This product has no certificates to request." };

  // Max 5 requests a day per shopper, to keep the inbox clean.
  const { rows: recent } = await pool.query("SELECT count(*)::int AS n FROM certificate_request WHERE user_id = $1 AND created_at > now() - interval '1 day'", [session.user.id]);
  if (recent[0].n >= 5) return { error: "You've sent a few requests today. Please try again tomorrow." };

  let requestId: string;
  try {
    const { rows: created } = await pool.query("INSERT INTO certificate_request (product_id, user_id, message) VALUES ($1, $2, $3) RETURNING id", [
      product.id,
      session.user.id,
      message,
    ]);
    requestId = String(created[0].id);
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { ok: true }; // already waiting
    throw e;
  }
  await notifyAdmins({
    kind: "certificate_request",
    title: `Certificate request: ${product.name}`,
    body: `${session.user.name || session.user.email}${message ? ` · “${message}”` : ""}`,
    href: "/admin/certificate-requests",
    dedupeKey: `certificate_request:${requestId}`,
  });
  refresh();
  return { ok: true };
}
