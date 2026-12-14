export function siteOrigin(): string {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const url = process.env.NODE_ENV === "development"
    ? process.env.BETTER_AUTH_URL || "http://localhost:3002"
    : process.env.SITE_URL || (vercelHost ? `https://${vercelHost}` : process.env.BETTER_AUTH_URL) || "http://localhost:3002";

  return new URL(url).origin;
}
