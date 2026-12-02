/*
 * Discounts: per-product sale prices and cart promo codes.
 *
 * SAMPLE DATA: the sales and codes below are placeholders so the UI can be
 * reviewed. Replace them with real promotions (later from the admin panel).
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

export const promoCodes: PromoCode[] = [
  { code: "WELCOME10", type: "percent", value: 10, description: "10% off your first order" },
  { code: "BIOME5", type: "amount", value: 5, minSpend: 40, expiresOn: "2027-01-31", description: "S$5 off orders over S$40" },
];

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
 * Validates a promo code against the cart.
 * `subtotal` is null while any product in the cart has no price yet.
 */
export function checkCode(input: string, subtotal: number | null, today: string): CodeCheck {
  const code = input.trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a promo code." };
  const promo = promoCodes.find((c) => c.code === code);
  if (!promo) return { ok: false, error: `“${code}” is not a valid code.` };
  if (promo.expiresOn && today > promo.expiresOn) return { ok: false, error: `“${code}” expired on ${formatDay(promo.expiresOn)}.` };
  if (promo.minSpend !== undefined && subtotal !== null && subtotal < promo.minSpend) {
    return { ok: false, error: `Spend S$${round2(promo.minSpend - subtotal).toFixed(2)} more to use “${code}”.` };
  }
  if (subtotal === null) return { ok: true, promo, discount: null };
  const raw = promo.type === "percent" ? subtotal * (promo.value / 100) : promo.value;
  return { ok: true, promo, discount: round2(Math.min(raw, subtotal)) };
}

/** Short label for a code's value, e.g. "10% off" or "S$5 off". */
export const codeValueLabel = (c: PromoCode) => (c.type === "percent" ? `${c.value}% off` : `S$${c.value} off`);
