/*
 * Discounts: per-product sale prices and cart promo codes.
 *
 * SAMPLE DATA: the sales below are placeholders so the UI can be reviewed.
 * Promo codes live in the database and are managed on the admin Promotions page.
 */
import type { Product } from "./products";

export type Sale = {
  /** Whole-number percentage off the regular price. */
  percentOff: number;
  /** Shown on the product page, e.g. "Launch offer". */
  label?: string;
  /** Last day of the sale (YYYY-MM-DD), shown to shoppers. */
  endsOn?: string;
};

/** What the cart needs to know about a promo code; the full record is in promo-data.ts. */
export type PromoCode = {
  code: string;
  type: "percent" | "amount";
  /** Percent (e.g. 10) or SGD amount (e.g. 5). */
  value: number;
  /** Minimum cart subtotal in SGD after sale prices. */
  minSpend?: number;
  /** Last valid day (YYYY-MM-DD, Singapore time). */
  expiresOn?: string;
  description: string;
};

/** Product sales by slug. */
export const sales: Record<string, Sale> = {
  "marine-collagen-powder": { percentOff: 20, label: "Launch offer", endsOn: "2026-12-31" },
  "hair-health-gummies": { percentOff: 15, label: "Launch offer", endsOn: "2026-12-31" },
};

export const getSale = (slug: string): Sale | null => sales[slug] ?? null;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Regular and current price for one unit. Prices may be null until set. */
export function pricing(p: Product) {
  const sale = getSale(p.slug);
  const regular = p.price;
  const current = regular === null ? null : sale ? round2(regular * (1 - sale.percentOff / 100)) : regular;
  return { regular, current, sale, onSale: !!sale };
}

/** Today as YYYY-MM-DD in Singapore time (call only in the browser or at request time). */
export function todaySG(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Singapore" }).format(now);
}

export function formatDay(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export type CodeCheck =
  | { ok: true; promo: PromoCode; /** SGD off, or null while prices are missing. */ discount: number | null }
  | { ok: false; error: string };

/**
 * Checks a promo code (already looked up on the server) against the cart.
 * `subtotal` is null while any product in the cart has no price yet.
 */
export function checkCode(promo: PromoCode, subtotal: number | null, today: string): CodeCheck {
  const { code } = promo;
  if (promo.expiresOn && today > promo.expiresOn) return { ok: false, error: `“${code}” expired on ${formatDay(promo.expiresOn)}.` };
  if (promo.minSpend !== undefined && subtotal !== null && subtotal < promo.minSpend) {
    return { ok: false, error: `Spend S$${round2(promo.minSpend - subtotal).toFixed(2)} more to use “${code}”.` };
  }
  if (subtotal === null) return { ok: true, promo, discount: null };
  const raw = promo.type === "percent" ? subtotal * (promo.value / 100) : promo.value;
  return { ok: true, promo, discount: round2(Math.min(raw, subtotal)) };
}

/** Reads a promo saved in the cart; anything unreadable counts as no code. */
export function parsePromo(raw: string): PromoCode | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as PromoCode;
    return typeof p?.code === "string" && (p.type === "percent" || p.type === "amount") && typeof p.value === "number" ? p : null;
  } catch {
    return null;
  }
}

/** Short label for a code's value, e.g. "10% off" or "S$5 off". */
export const codeValueLabel = (c: Pick<PromoCode, "type" | "value">) => (c.type === "percent" ? `${c.value}% off` : `S$${c.value} off`);
