import { randomUUID } from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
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
  return { uploadUrl, publicUrl: `https://${bucket}.s3.${region}.amazonaws.com/${key}` };
}
