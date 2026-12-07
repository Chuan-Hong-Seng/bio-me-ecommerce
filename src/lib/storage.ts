/*
 * Product image uploads. Images will be stored in AWS S3; until the AWS
 * account is set up, admins add images by URL or site path instead.
 *
 * To turn uploads on, set AWS_REGION, AWS_S3_BUCKET, AWS_ACCESS_KEY_ID and
 * AWS_SECRET_ACCESS_KEY, then implement uploadImage() with @aws-sdk/client-s3.
 */
export const uploadsEnabled = Boolean(
  process.env.AWS_REGION && process.env.AWS_S3_BUCKET && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY,
);

/** Image URLs must be a site path ("/images/...") or an https URL. */
export function isImageUrl(value: string) {
  return /^\/[^/]/.test(value) || /^https:\/\/\S+$/.test(value);
}
