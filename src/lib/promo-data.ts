/*
 * Promo codes stored in the database. Server-only.
 * Admin pages must check the admin role first (see requireAdmin); findPromoForCart is public.
 */
import { getPool } from "./db";
import { formatDay, todaySG, type PromoCode } from "./promotions";

export type PromoStatus = "active" | "scheduled" | "expired" | "paused" | "used-up";

export type Promo = {
  id: string;
  code: string;
  type: "percent" | "amount";
  value: number;
  minSpend: number | null;
  startsOn: string | null;
  expiresOn: string | null;
  usageLimit: number | null;
  active: boolean;
  description: string;
  createdAt: string;
  /** Orders that used the code, cancelled ones excluded. */
  used: number;
  /** SGD taken off by those orders. */
  discountGiven: number;
  lastUsed: string | null;
  status: PromoStatus;
};

export function promoStatus(p: Pick<Promo, "active" | "startsOn" | "expiresOn" | "usageLimit" | "used">, today = todaySG()): PromoStatus {
  if (!p.active) return "paused";
  if (p.expiresOn && today > p.expiresOn) return "expired";
  if (p.startsOn && today < p.startsOn) return "scheduled";
  if (p.usageLimit !== null && p.used >= p.usageLimit) return "used-up";
  return "active";
}

const select = `
  SELECT p.*, coalesce(u.used, 0)::int AS used, coalesce(u.discount, 0)::float AS discount_given, u.last_used
    FROM promo_code p
    LEFT JOIN (SELECT upper(promo_code) AS code, count(*) AS used, sum(discount) AS discount, max(created_at) AS last_used
                 FROM customer_order WHERE promo_code IS NOT NULL AND status <> 'cancelled' GROUP BY 1) u ON u.code = p.code`;

const toPromo = (r: Record<string, unknown>, today: string): Promo => {
  const p = {
    id: String(r.id),
    code: r.code as string,
    type: r.type as Promo["type"],
    value: Number(r.value),
    minSpend: r.min_spend === null ? null : Number(r.min_spend),
    // DATE columns come back as local-midnight Date objects; format by parts to keep the calendar day.
    startsOn: r.starts_on ? isoDay(r.starts_on as Date) : null,
    expiresOn: r.expires_on ? isoDay(r.expires_on as Date) : null,
    usageLimit: r.usage_limit === null ? null : Number(r.usage_limit),
    active: Boolean(r.active),
    description: r.description as string,
    createdAt: new Date(r.created_at as string).toISOString(),
    used: Number(r.used),
    discountGiven: Number(r.discount_given),
    lastUsed: r.last_used ? new Date(r.last_used as string).toISOString() : null,
  };
  return { ...p, status: promoStatus(p, today) };
};

function isoDay(d: Date | string) {
  if (typeof d === "string") return d.slice(0, 10);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Every promo code with its usage, newest first. */
export async function listPromos() {
  const today = todaySG();
  const { rows } = await getPool().query(`${select} ORDER BY p.created_at DESC, p.id DESC`);
  return { promos: rows.map((r) => toPromo(r, today)), today };
}

/**
 * Looks up a code typed in the cart. Returns what the cart needs, or why it can't be used.
 * Minimum spend is checked in the cart, which knows the subtotal.
 */
export async function findPromoForCart(input: string): Promise<{ ok: true; promo: PromoCode } | { ok: false; error: string }> {
  const code = input.trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a promo code." };
  if (!/^[A-Z0-9]{3,20}$/.test(code)) return { ok: false, error: `“${code}” is not a valid code.` };
  const { rows } = await getPool().query(`${select} WHERE p.code = $1`, [code]);
  if (!rows[0]) return { ok: false, error: `“${code}” is not a valid code.` };
  const p = toPromo(rows[0], todaySG());
  switch (p.status) {
    case "paused":
      return { ok: false, error: `“${code}” is not a valid code.` };
    case "scheduled":
      return { ok: false, error: `“${code}” starts on ${formatDay(p.startsOn!)}.` };
    case "expired":
      return { ok: false, error: `“${code}” expired on ${formatDay(p.expiresOn!)}.` };
    case "used-up":
      return { ok: false, error: `“${code}” has been fully redeemed.` };
  }
  return {
    ok: true,
    promo: {
      code: p.code,
      type: p.type,
      value: p.value,
      ...(p.minSpend !== null && { minSpend: p.minSpend }),
      ...(p.expiresOn && { expiresOn: p.expiresOn }),
      description: p.description,
    },
  };
}

