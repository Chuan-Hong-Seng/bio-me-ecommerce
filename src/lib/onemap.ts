/*
 * Postal code → street address through OneMap, Singapore's official map service.
 * OneMap needs a free account: set ONEMAP_EMAIL and ONEMAP_PASSWORD. Without them
 * lookups return null and shoppers type the address themselves.
 */

const BASE = "https://www.onemap.gov.sg";

export const onemapEnabled = Boolean(process.env.ONEMAP_EMAIL && process.env.ONEMAP_PASSWORD);

let token: { value: string; expires: number } | null = null;

async function getToken(): Promise<string | null> {
  if (!onemapEnabled) return null;
  // Tokens last three days; renew an hour early.
  if (token && token.expires - 3600_000 > Date.now()) return token.value;
  const res = await fetch(`${BASE}/api/auth/post/getToken`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: process.env.ONEMAP_EMAIL, password: process.env.ONEMAP_PASSWORD }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    console.error("onemap token failed", res.status);
    return null;
  }
  const body = (await res.json()) as { access_token?: string; expiry_timestamp?: string };
  if (!body.access_token) return null;
  token = { value: body.access_token, expires: Number(body.expiry_timestamp ?? 0) * 1000 || Date.now() + 24 * 3600_000 };
  return token.value;
}

export type PostalAddress = { block: string; street: string; building: string; address: string };

const found = new Map<string, PostalAddress | null>();

const title = (s: string) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

/** The address for a 6-digit postal code, or null when unknown or OneMap is unavailable. */
export async function lookupPostalCode(code: string): Promise<PostalAddress | null | undefined> {
  if (!/^\d{6}$/.test(code)) return null;
  if (found.has(code)) return found.get(code);
  const t = await getToken();
  if (!t) return undefined;
  const url = `${BASE}/api/common/elastic/search?searchVal=${code}&returnGeom=N&getAddrDetails=Y&pageNum=1`;
  const res = await fetch(url, { headers: { Authorization: t }, signal: AbortSignal.timeout(8000) });
  if (res.status === 401) token = null;
  if (!res.ok) return undefined;
  const body = (await res.json()) as { results?: { BLK_NO: string; ROAD_NAME: string; BUILDING: string; POSTAL: string }[] };
  const r = body.results?.find((x) => x.POSTAL === code);
  const result = r
    ? {
        block: r.BLK_NO === "NIL" ? "" : r.BLK_NO,
        street: title(r.ROAD_NAME),
        building: r.BUILDING === "NIL" ? "" : title(r.BUILDING),
        address: [r.BLK_NO === "NIL" ? "" : r.BLK_NO, title(r.ROAD_NAME)].filter(Boolean).join(" "),
      }
    : null;
  if (found.size > 5000) found.clear();
  found.set(code, result);
  return result;
}
