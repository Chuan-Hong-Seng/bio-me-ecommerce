import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/*
 * Product image uploads go straight from the admin's browser to AWS S3 using
 * a short-lived presigned PUT URL, so files never pass through our server.
 *
 * Needs AWS_REGION, AWS_S3_BUCKET_NAME, AWS_ACCESS_KEY_ID and
 * AWS_SECRET_ACCESS_KEY. The bucket must allow public read on "products/*"
 * and CORS PUT from the site's origins.
 */
const region = process.env.AWS_REGION;
const bucket = process.env.AWS_S3_BUCKET_NAME;

export const uploadsEnabled = Boolean(region && bucket && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

let client: S3Client | null = null;
const s3 = () => (client ??= new S3Client({ region }));

/** Image URLs must be a site path ("/images/...") or an https URL. */
export function isImageUrl(value: string) {
  return /^\/[^/]/.test(value) || /^https:\/\/\S+$/.test(value);
}

export type UploadTicket = { uploadUrl: string; publicUrl: string };

/** Signs a one-off upload for a product image. Throws a user-facing message on bad input. */
export async function createProductImageUpload(contentType: string, size: number): Promise<UploadTicket> {
  if (!uploadsEnabled) throw new Error("Image upload isn't set up yet.");
  const ext = EXTENSIONS[contentType];
  if (!ext) throw new Error("Use a JPG, PNG or WebP image.");
  if (!Number.isInteger(size) || size <= 0 || size > MAX_UPLOAD_BYTES) throw new Error("Images must be 5 MB or smaller.");

  const now = new Date();
  const key = `products/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${ext}`;
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
    ContentLength: size,
    CacheControl: "public, max-age=31536000, immutable",
  });
  const uploadUrl = await getSignedUrl(s3(), command, { expiresIn: 300 });
  return { uploadUrl, publicUrl: publicObjectUrl(key) };
}

/* ---------- Customer profile photos ---------- */

/*
 * Profile photos sit under "products/avatars/" because the bucket currently
 * allows public read on "products/*" only. Keys include the user id so one
 * customer cannot claim another customer's file.
 */
const USER_ID = /^[A-Za-z0-9_-]{8,128}$/;
const AVATAR_KEY = /^products\/avatars\/[A-Za-z0-9_-]{8,128}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

export const avatarPrefix = (userId: string) => `products/avatars/${userId}/`;

export function publicObjectUrl(key: string) {
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
}

export function isAvatarKey(userId: string, key: string) {
  return USER_ID.test(userId) && AVATAR_KEY.test(key) && key.startsWith(avatarPrefix(userId));
}

/** Returns our S3 key when this URL is a profile photo we stored for this user. */
export function avatarKeyFromUrl(url: string, userId: string) {
  if (!uploadsEnabled) return null;
  const prefix = publicObjectUrl("");
  if (!url.startsWith(prefix)) return null;
  const key = url.slice(prefix.length);
  return isAvatarKey(userId, key) ? key : null;
}

/** Signs a one-off upload for the signed-in customer's profile photo. */
export async function createAvatarUpload(userId: string, contentType: string, size: number): Promise<UploadTicket> {
  if (!uploadsEnabled) throw new Error("Image upload isn't set up yet.");
  if (!USER_ID.test(userId)) throw new Error("Couldn't start the upload. Try again.");
  const ext = EXTENSIONS[contentType];
  if (!ext) throw new Error("Use a JPG, PNG or WebP image.");
  if (!Number.isInteger(size) || size <= 0 || size > MAX_UPLOAD_BYTES) throw new Error("Images must be 5 MB or smaller.");

  const key = `${avatarPrefix(userId)}${randomUUID()}.${ext}`;
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
    ContentLength: size,
    CacheControl: "public, max-age=31536000, immutable",
  });
  const uploadUrl = await getSignedUrl(s3(), command, { expiresIn: 300 });
  return { uploadUrl, publicUrl: publicObjectUrl(key) };
}

/** True when the uploaded object exists and is a JPEG, PNG or WebP of allowed size. */
export async function avatarObjectReady(key: string) {
  const head = await s3().send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  const type = head.ContentType ?? "";
  const size = head.ContentLength ?? 0;
  return Boolean(EXTENSIONS[type]) && size > 0 && size <= MAX_UPLOAD_BYTES;
}

/* ---------- Product certificates (private) ---------- */

export const MAX_CERTIFICATE_BYTES = 10 * 1024 * 1024;
const CERT_EXTENSIONS: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
export const certificateTypes = Object.keys(CERT_EXTENSIONS);

/** Where a product's certificate files live. Nothing under this prefix is public. */
export const certificatePrefix = (productId: string) => `certificates/${productId}/`;

/** Certificates uploaded from the product form before the product is saved; linked to it on save. */
export const STAGED_CERT_PREFIX = "certificates/new/";

export const isStagedCertificateKey = (key: string) => /^certificates\/new\/[0-9a-f-]{36}\.(pdf|jpg|png)$/.test(key);

/** Signs a one-off upload of a certificate file. Throws a user-facing message on bad input. */
export async function createCertificateUpload(productId: string | null, contentType: string, size: number): Promise<{ uploadUrl: string; key: string }> {
  if (!uploadsEnabled) throw new Error("File upload isn't set up yet.");
  const ext = CERT_EXTENSIONS[contentType];
  if (!ext) throw new Error("Use a PDF, JPG or PNG file.");
  if (!Number.isInteger(size) || size <= 0 || size > MAX_CERTIFICATE_BYTES) throw new Error("Certificates must be 10 MB or smaller.");
  const key = `${productId ? certificatePrefix(productId) : STAGED_CERT_PREFIX}${randomUUID()}.${ext}`;
  const command = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType, ContentLength: size });
  return { uploadUrl: await getSignedUrl(s3(), command, { expiresIn: 300 }), key };
}

/** A link that opens a private certificate for a few minutes. */
export async function certificateViewUrl(key: string, fileName: string) {
  const safeName = fileName.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "certificate";
  const command = new GetObjectCommand({ Bucket: bucket, Key: key, ResponseContentDisposition: `inline; filename="${safeName}"` });
  return getSignedUrl(s3(), command, { expiresIn: 300 });
}

export async function deleteStoredFile(key: string) {
  await s3().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
