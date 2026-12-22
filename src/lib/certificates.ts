/*
 * Product certificates and shoppers' requests to see them. Server-only.
 * Files are private in S3; /api/certificates/[id] checks access, then redirects
 * to a link that works for a few minutes.
 */
import { cacheLife, cacheTag } from "next/cache";
import { getPool } from "./db";

/** How long an approved shopper can open the certificates. */
export const ACCESS_DAYS = 30;

export type Certificate = {
  id: string;
  productId: string;
  title: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  validUntil: string | null;
  createdAt: string;
};

export type RequestStatus = "pending" | "approved" | "declined";

export type CertificateRequest = {
  id: string;
  status: RequestStatus;
  message: string;
  reply: string;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
  accessUntil: string | null;
  product: { id: string; name: string; slug: string; image: string | null };
  customer: { id: string; name: string; email: string };
};

const iso = (v: Date | string | null) => (v ? new Date(v).toISOString() : null);

const toCertificate = (r: Record<string, unknown>): Certificate => ({
  id: String(r.id),
  productId: String(r.product_id),
  title: r.title as string,
  fileName: r.file_name as string,
  contentType: r.content_type as string,
  sizeBytes: r.size_bytes as number,
  validUntil: (r.valid_until as string | null) ?? null,
  createdAt: iso(r.created_at as Date)!,
});

export async function listCertificates(productId: string): Promise<Certificate[]> {
  // valid_until as text: a JS Date would shift the day across time zones.
  const { rows } = await getPool().query(
    "SELECT id, product_id, title, file_name, content_type, size_bytes, valid_until::text AS valid_until, created_at FROM product_certificate WHERE product_id = $1 ORDER BY created_at, id",
    [productId],
  );
  return rows.map(toCertificate);
}

export async function getCertificateFile(id: string) {
  if (!/^\d+$/.test(id)) return null;
  const { rows } = await getPool().query("SELECT id, product_id, file_key, file_name FROM product_certificate WHERE id = $1", [id]);
  return (rows[0] as { id: string; product_id: string; file_key: string; file_name: string } | undefined) ?? null;
}

/** True when this shopper has an approved request for the product that hasn't run out. */
export async function hasAccess(userId: string, productId: string) {
  const { rows } = await getPool().query(
    "SELECT 1 FROM certificate_request WHERE user_id = $1 AND product_id = $2 AND status = 'approved' AND access_until > now() LIMIT 1",
    [userId, productId],
  );
  return rows.length > 0;
}

type PublicCertificates = {
  productId: string;
  certificates: { id: string; title: string; validUntil: string | null; isPdf: boolean }[];
};

/** Certificate titles for a product page. Cached: every shopper sees the same locked list. */
export async function publicCertificatesForSlug(slug: string): Promise<PublicCertificates | null> {
  "use cache";
  cacheTag("certificates");
  cacheLife("max");

  const { rows: product } = await getPool().query("SELECT id FROM product WHERE slug = $1 AND status = 'active'", [slug]);
  if (!product[0]) return null;
  const productId = String(product[0].id);
  const certificates = await listCertificates(productId);
  if (certificates.length === 0) return null;
  return {
    productId,
    certificates: certificates.map((c) => ({ id: c.id, title: c.title, validUntil: c.validUntil, isPdf: c.contentType === "application/pdf" })),
  };
}

/** What the product page needs: the product's certificate titles and this shopper's latest request. */
export async function certificateStateForProduct(slug: string, userId: string | null) {
  const published = await publicCertificatesForSlug(slug);
  if (!published) return null;
  let request: { id: string; status: RequestStatus; reply: string; createdAt: string; accessUntil: string | null } | null = null;
  let open = false;
  if (userId) {
    const { rows } = await getPool().query(
      `SELECT id, status, reply, created_at, access_until, (status = 'approved' AND access_until > now()) AS open
         FROM certificate_request WHERE user_id = $1 AND product_id = $2 ORDER BY created_at DESC LIMIT 1`,
      [userId, published.productId],
    );
    if (rows[0]) {
      request = { id: String(rows[0].id), status: rows[0].status, reply: rows[0].reply, createdAt: iso(rows[0].created_at)!, accessUntil: iso(rows[0].access_until) };
      open = Boolean(rows[0].open);
    }
  }
  return { ...published, request, open };
}

export async function listCertificateRequests(): Promise<{ requests: CertificateRequest[]; now: number }> {
  const { rows } = await getPool().query(`
    SELECT r.*, p.name AS product_name, p.slug AS product_slug, p.images->>0 AS product_image, u.name AS user_name, u.email AS user_email
      FROM certificate_request r
      JOIN product p ON p.id = r.product_id
      JOIN "user" u ON u.id = r.user_id
     ORDER BY (r.status = 'pending') DESC, r.created_at DESC
     LIMIT 500`);
  return {
    requests: rows.map((r) => ({
      id: String(r.id),
      status: r.status,
      message: r.message,
      reply: r.reply,
      createdAt: iso(r.created_at)!,
      decidedAt: iso(r.decided_at),
      decidedBy: r.decided_by,
      accessUntil: iso(r.access_until),
      product: { id: String(r.product_id), name: r.product_name, slug: r.product_slug, image: r.product_image },
      customer: { id: r.user_id, name: r.user_name, email: r.user_email },
    })),
    now: Date.now(),
  };
}
