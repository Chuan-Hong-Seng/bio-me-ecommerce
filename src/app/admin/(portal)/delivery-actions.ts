"use server";

import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin-data";
import { writeDelivery } from "@/lib/delivery-settings";
import type { FormState } from "./catalog-actions";

const amount = (f: FormData, key: string) => String(f.get(key) ?? "").trim();

/** Saves the delivery fee and the optional free-delivery threshold. */
export async function saveDelivery(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/delivery");
  const fee = Number(amount(form, "fee"));
  if (amount(form, "fee") === "" || !Number.isFinite(fee) || fee < 0 || fee > 200) return { error: "Enter a delivery fee from S$0 to S$200." };
  const freeOn = form.get("freeOn") === "on";
  const freeOverRaw = amount(form, "freeOver");
  const freeOver = freeOn ? Number(freeOverRaw) : null;
  if (freeOver !== null && (freeOverRaw === "" || !Number.isFinite(freeOver) || freeOver <= 0 || freeOver > 10000)) return { error: "Enter the order amount for free delivery, e.g. 60." };

  try {
    await writeDelivery({ fee: Math.round(fee * 100) / 100, freeOver: freeOver === null ? null : Math.round(freeOver * 100) / 100 });
  } catch {
    return { error: "Couldn't save. Please try again." };
  }
  // The fee is part of the cached storefront catalogue.
  updateTag("catalog");
  refresh();
  return { ok: "Delivery settings saved. The shop shows them now.", at: Date.now() };
}
