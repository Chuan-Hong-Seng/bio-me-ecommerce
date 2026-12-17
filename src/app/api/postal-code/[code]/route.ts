import { lookupPostalCode } from "@/lib/onemap";

// Guests use checkout too, so instead of requiring sign-in, cap lookups per visitor (per server instance).
const WINDOW_MS = 10 * 60_000;
const LIMIT = 40;
const hits = new Map<string, { n: number; since: number }>();

function allowed(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.since > WINDOW_MS) {
    if (hits.size > 10_000) hits.clear();
    hits.set(ip, { n: 1, since: now });
    return true;
  }
  h.n += 1;
  return h.n <= LIMIT;
}

/** Address for a Singapore postal code, used to fill in the checkout form. */
export async function GET(req: Request, ctx: RouteContext<"/api/postal-code/[code]">) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allowed(ip)) return Response.json({ error: "Too many lookups" }, { status: 429 });
  const { code } = await ctx.params;
  const result = await lookupPostalCode(code).catch(() => undefined);
  // undefined: lookup unavailable right now; null: no such postal code.
  if (result === undefined) return Response.json({ available: false }, { status: 503 });
  if (result === null) return Response.json({ found: false }, { status: 404, headers: { "cache-control": "private, max-age=3600" } });
  return Response.json(result, { headers: { "cache-control": "private, max-age=86400" } });
}
