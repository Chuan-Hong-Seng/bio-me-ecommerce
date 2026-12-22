"use server";

import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin-data";
import { ACCESS_DAYS } from "@/lib/certificates";
import { getPool } from "@/lib/db";
import { certificatePrefix, certificateTypes, createCertificateUpload, deleteStoredFile, isStagedCertificateKey, MAX_CERTIFICATE_BYTES } from "@/lib/storage";
import type { FormState } from "./catalog-actions";

const text = (f: FormData, key: string, max = 200) => String(f.get(key) ?? "").trim().slice(0, max);

/* ---------- Files ---------- */

export async function requestCertificateUpload(productId: string, contentType: string, size: number): Promise<{ uploadUrl: string; key: string } | { error: string }> {
  await requireAdmin(`/admin/products/${productId}`);
  if (!/^\d+$/.test(productId)) return { error: "Unknown product." };
  try {
    return await createCertificateUpload(productId, String(contentType), Number(size));
  } catch (e) {
    console.error("requestCertificateUpload", e);
    return { error: e instanceof Error && !("$metadata" in e) ? e.message : "Couldn't start the upload. Try again." };
  }
}

/** Saves an uploaded file as a certificate. The key must be one we signed for this product. */
/** Upload for the product form: the product may not exist yet, so the file waits under certificates/new/. */
export async function requestStagedCertificateUpload(contentType: string, size: number): Promise<{ uploadUrl: string; key: string } | { error: string }> {
  await requireAdmin("/admin/products");
  try {
    return await createCertificateUpload(null, String(contentType), Number(size));
  } catch (e) {
    console.error("requestStagedCertificateUpload", e);
    return { error: e instanceof Error && !("$metadata" in e) ? e.message : "Couldn't start the upload. Try again." };
  }
}

/** Removes a staged file the admin took off the form before saving. Files already linked to a product are left alone. */
export async function discardStagedCertificate(key: string) {
  await requireAdmin("/admin/products");
  if (!isStagedCertificateKey(key)) return;
  const { rowCount } = await getPool().query("SELECT 1 FROM product_certificate WHERE file_key = $1", [key]);
  if (!rowCount) await deleteStoredFile(key).catch((e) => console.error("discardStagedCertificate", e));
}

export async function saveCertificate(input: { productId: string; key: string; title: string; fileName: string; contentType: string; size: number; validUntil: string }): Promise<FormState> {
  await requireAdmin(`/admin/products/${input.productId}`);
  const title = String(input.title).replace(/\s+/g, " ").trim().slice(0, 80);
  const key = String(input.key);
  const keyPattern = new RegExp(`^${certificatePrefix(input.productId).replace(/\//g, "\\/")}[0-9a-f-]{36}\\.(pdf|jpg|png)$`);
  if (!title) return { error: "Give the certificate a name, e.g. Halal certificate." };
  if (!keyPattern.test(key)) return { error: "That upload isn't valid. Try again." };
  if (!certificateTypes.includes(input.contentType)) return { error: "Use a PDF, JPG or PNG file." };
  const size = Number(input.size);
  if (!Number.isInteger(size) || size <= 0 || size > MAX_CERTIFICATE_BYTES) return { error: "Certificates must be 10 MB or smaller." };
  const validUntil = /^\d{4}-\d{2}-\d{2}$/.test(input.validUntil) ? input.validUntil : null;
  await getPool().query(
    `INSERT INTO product_certificate (product_id, title, file_key, file_name, content_type, size_bytes, valid_until)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [input.productId, title, key, String(input.fileName).slice(0, 200), input.contentType, size, validUntil],
  );
  updateTag("certificates");
  refresh();
  return { ok: `“${title}” added.`, at: Date.now() };
}

export async function deleteCertificate(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/products");
  const { rows } = await getPool().query("DELETE FROM product_certificate WHERE id = $1 RETURNING title, file_key", [text(form, "id")]);
  if (!rows[0]) return { error: "That certificate no longer exists." };
  await deleteStoredFile(rows[0].file_key).catch((e) => console.error("deleteStoredFile", e));
  updateTag("certificates");
  refresh();
  return { ok: `“${rows[0].title}” deleted.`, at: Date.now() };
}

/* ---------- Requests ---------- */

export async function approveRequest(_prev: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireAdmin("/admin/certificate-requests");
  const { rowCount } = await getPool().query(
    `UPDATE certificate_request SET status = 'approved', reply = '', decided_by = $2, decided_at = now(),
            access_until = now() + make_interval(days => $3)
      WHERE id = $1 AND status <> 'approved'`,
    [text(form, "id"), user.name, ACCESS_DAYS],
  );
  if (!rowCount) return { error: "That request was already handled." };
  refresh();
  return { ok: `Approved. The customer can view the certificates for ${ACCESS_DAYS} days.`, at: Date.now() };
}

export async function declineRequest(_prev: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireAdmin("/admin/certificate-requests");
  const reply = text(form, "reply", 300);
  const { rowCount } = await getPool().query(
    `UPDATE certificate_request SET status = 'declined', reply = $3, decided_by = $2, decided_at = now(), access_until = NULL
      WHERE id = $1 AND status = 'pending'`,
    [text(form, "id"), user.name, reply],
  );
  if (!rowCount) return { error: "That request was already handled." };
  refresh();
  return { ok: "Request declined.", at: Date.now() };
}

/** Ends access early, e.g. if it was approved by mistake. */
export async function revokeRequest(_prev: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireAdmin("/admin/certificate-requests");
  const { rowCount } = await getPool().query(
    `UPDATE certificate_request SET status = 'declined', reply = 'Access ended by the store.', decided_by = $2, decided_at = now(), access_until = NULL
      WHERE id = $1 AND status = 'approved'`,
    [text(form, "id"), user.name],
  );
  if (!rowCount) return { error: "That request is not approved." };
  refresh();
  return { ok: "Access removed.", at: Date.now() };
}
