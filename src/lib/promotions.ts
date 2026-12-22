/*
 * Discounts: per-product sale prices and cart promo codes.
 *
 * Sales live on the product (set in Admin → Products) and ride along on the catalogue.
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

/** Calendar day from a Postgres date, a Date, or a YYYY-MM-DD string. */
export function saleDay(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) {
    // Postgres DATE values arrive as midnight in the server timezone; read the Singapore calendar day.
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Singapore" }).format(value);
  }
  const day = String(value).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : undefined;
}

/** Sale saved on a product row, or null when the product is not on sale. */
export function parseSale(percent: unknown, label?: unknown, endsOn?: unknown): Sale | null {
  if (percent === null || percent === undefined || percent === "") return null;
  const n = Number(percent);
  if (!Number.isFinite(n) || n < 1) return null;
  const sale: Sale = { percentOff: Math.min(90, Math.round(n)) };
  const text = String(label ?? "").trim();
  if (text) sale.label = text;
  const day = saleDay(endsOn);
  if (day) sale.endsOn = day;
  return sale;
}

/** True while the sale has no end date, or today is on or before that last day. */
export function saleIsLive(sale: Sale | null | undefined, today: string): sale is Sale {
  return !!sale && (!sale.endsOn || sale.endsOn >= today);
}

/**
 * Current sale on a catalogue product, or null.
 * Pass `today` (YYYY-MM-DD, Singapore) to drop sales whose end date has passed.
 * Omit it only in a prerender fallback, where the live day is not known yet.
 */
export function getSale(p: Pick<Product, "sale">, today?: string | null): Sale | null {
  const sale = p.sale ?? null;
  if (!sale) return null;
  if (today && !saleIsLive(sale, today)) return null;
  return sale;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Regular and current price for one unit. Prices may be null until set. */
export function pricing(p: Product, today?: string | null) {
  const sale = getSale(p, today);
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
