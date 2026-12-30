"use server";

import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin-data";
import { overseasCountries, type CountryRate } from "@/lib/delivery-rules";
import { overseasQuote } from "@/lib/parcel";
import { writeDelivery } from "@/lib/delivery-settings";
import type { FormState } from "./catalog-actions";

const field = (f: FormData, key: string) => String(f.get(key) ?? "").trim();
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * One country's fee, optional free-delivery amount and delivery time, read from fields named
 * `${prefix}fee`, `${prefix}freeOn`, `${prefix}freeOver` and `${prefix}eta`.
 */
function readRate(form: FormData, prefix: string, where: string, feeOverride?: number): CountryRate | { error: string } {
  const feeRaw = feeOverride === undefined ? field(form, `${prefix}fee`) : String(feeOverride);
  const fee = Number(feeRaw);
  if (feeRaw === "" || !Number.isFinite(fee) || fee < 0 || fee > 500) return { error: `Enter a delivery fee for ${where} from S$0 to S$500.` };
  const freeOn = form.get(`${prefix}freeOn`) === "on";
  const freeRaw = field(form, `${prefix}freeOver`);
  const freeOver = freeOn ? Number(freeRaw) : null;
  if (freeOver !== null && (freeRaw === "" || !Number.isFinite(freeOver) || freeOver <= 0 || freeOver > 10000))
    return { error: `Enter the order amount for free delivery to ${where}, e.g. 60.` };
  return { fee: round2(fee), freeOver: freeOver === null ? null : round2(freeOver), eta: field(form, `${prefix}eta`).slice(0, 60) };
}

/** Saves Singapore's delivery fee and the overseas countries we ship to. */
export async function saveDelivery(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/delivery");
  const sg = readRate(form, "", "Singapore");
  if ("error" in sg) return sg;
  const overseas: Record<string, CountryRate> = {};
  for (const c of overseasCountries) {
    if (form.get(`${c.code}_on`) !== "on") continue;
    // Overseas postage is calculated from parcel weight. Store the 0.5 kg Saver fee as the starting rate.
    const start = overseasQuote(c.code, 500);
    const rate = readRate(form, `${c.code}_`, c.name, start?.fee);
    if ("error" in rate) return rate;
    overseas[c.code] = rate;
  }

  try {
    await writeDelivery({ ...sg, overseas });
  } catch {
    return { error: "Couldn't save. Please try again." };
  }
  // The fee is part of the cached storefront catalogue.
  updateTag("catalog");
  refresh();
  return { ok: "Delivery settings saved. The shop shows them now.", at: Date.now() };
}
