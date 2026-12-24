/** Public address Google and share links should use. */
export const productionOrigin = "https://www.biomewellness.co";

export function siteOrigin(): string {
  const url =
    process.env.NODE_ENV === "development"
      ? process.env.BETTER_AUTH_URL || "http://localhost:3002"
      : process.env.SITE_URL || productionOrigin;

  return new URL(url).origin;
}
