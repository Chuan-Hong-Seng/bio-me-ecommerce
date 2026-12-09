"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/admin-data";
import { getPool } from "@/lib/db";
import type { FormState } from "./catalog-actions";

const text = (f: FormData, key: string, max = 200) => String(f.get(key) ?? "").trim().slice(0, max);
const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

/** Adds a promo code, or updates it when the form carries an id. */
export async function savePromo(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/promotions");
  const id = text(form, "id");
  const code = text(form, "code", 20).toUpperCase();
  const type = text(form, "type") === "amount" ? "amount" : "percent";
  const value = Number(text(form, "value"));
  const minSpendRaw = text(form, "minSpend");
  const usageLimitRaw = text(form, "usageLimit");
  const startsOn = text(form, "startsOn");
  const expiresOn = text(form, "expiresOn");
  const description = text(form, "description", 120);
  const active = form.get("active") === "on";

  if (!/^[A-Z0-9]{3,20}$/.test(code)) return { error: "Codes use 3–20 letters and numbers, no spaces." };
  if (!Number.isFinite(value) || value <= 0) return { error: "Enter a discount above zero." };
  if (type === "percent" && value > 100) return { error: "A percentage can't be more than 100." };
  const minSpend = minSpendRaw === "" ? null : Number(minSpendRaw);
  if (minSpend !== null && (!Number.isFinite(minSpend) || minSpend < 0)) return { error: "Minimum spend must be zero or more." };
  if (type === "amount" && minSpend !== null && minSpend > 0 && value > minSpend) return { error: "The discount is bigger than the minimum spend." };
  const usageLimit = usageLimitRaw === "" ? null : Number.parseInt(usageLimitRaw, 10);
  if (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) return { error: "Usage limit must be 1 or more." };
  if (startsOn && !isDay(startsOn)) return { error: "Check the start date." };
  if (expiresOn && !isDay(expiresOn)) return { error: "Check the end date." };
  if (startsOn && expiresOn && startsOn > expiresOn) return { error: "The end date is before the start date." };

  const values = [code, type, value, minSpend, startsOn || null, expiresOn || null, usageLimit, active, description || defaultDescription(type, value, minSpend)];
  try {
    if (id) {
      const { rowCount } = await getPool().query(
        `UPDATE promo_code SET code = $2, type = $3, value = $4, min_spend = $5, starts_on = $6, expires_on = $7,
                usage_limit = $8, active = $9, description = $10, updated_at = now() WHERE id = $1`,
        [id, ...values],
      );
      if (!rowCount) return { error: "That code no longer exists." };
    } else {
      await getPool().query(
        `INSERT INTO promo_code (code, type, value, min_spend, starts_on, expires_on, usage_limit, active, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        values,
      );
    }
  } catch (e) {
    if ((e as { code?: string })?.code === "23505") return { error: `${code} already exists.` };
    throw e;
  }
  refresh();
  return { ok: id ? `${code} saved.` : `${code} added.`, at: Date.now() };
}

function defaultDescription(type: string, value: number, minSpend: number | null) {
  const off = type === "percent" ? `${value}% off` : `S$${value} off`;
  return minSpend ? `${off} orders over S$${minSpend}` : `${off} your order`;
}

/** Pauses or resumes a code without changing anything else. */
export async function setPromoActive(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/promotions");
  const active = text(form, "active") === "true";
  await getPool().query("UPDATE promo_code SET active = $2, updated_at = now() WHERE id = $1", [text(form, "id"), active]);
  refresh();
  return { ok: active ? "Code resumed." : "Code paused.", at: Date.now() };
}

/** Deletes a code nobody has used; used codes are paused instead so order history stays readable. */
export async function deletePromo(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/promotions");
  const id = text(form, "id");
  const { rows } = await getPool().query(
    `SELECT p.code, (SELECT count(*)::int FROM customer_order o WHERE upper(o.promo_code) = p.code) AS used FROM promo_code p WHERE p.id = $1`,
    [id],
  );
  if (!rows[0]) return { error: "That code no longer exists." };
  if (rows[0].used > 0) return { error: `${rows[0].code} has been used on ${rows[0].used} order${rows[0].used === 1 ? "" : "s"}. Pause it instead.` };
  await getPool().query("DELETE FROM promo_code WHERE id = $1", [id]);
  refresh();
  return { ok: `${rows[0].code} deleted.`, at: Date.now() };
}
