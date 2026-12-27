/* Reads and writes the delivery settings. Server-only. */
import { getPool } from "./db";
import { defaultDelivery, overseasCountries, type CountryRate, type DeliverySettings } from "./delivery-rules";

/** A stored rate, checked; null when it isn't usable. */
function parseRate(v: unknown, fallbackFee: number | null): CountryRate | null {
  const r = (v ?? {}) as Partial<Record<keyof CountryRate, unknown>>;
  const fee = Number(r.fee);
  const freeOver = r.freeOver === null || r.freeOver === undefined ? null : Number(r.freeOver);
  const okFee = Number.isFinite(fee) && fee >= 0 ? fee : fallbackFee;
  if (okFee === null) return null;
  return {
    fee: okFee,
    freeOver: freeOver !== null && Number.isFinite(freeOver) && freeOver > 0 ? freeOver : null,
    eta: typeof r.eta === "string" ? r.eta.slice(0, 60) : "",
  };
}

/** The current delivery settings, straight from the database (never cached). */
export async function readDelivery(): Promise<DeliverySettings> {
  try {
    const { rows } = await getPool().query("SELECT value FROM store_setting WHERE key = 'delivery'");
    const v = rows[0]?.value as (Record<string, unknown> & { overseas?: Record<string, unknown> }) | undefined;
    if (!v) return defaultDelivery;
    const sg = parseRate(v, defaultDelivery.fee)!;
    const overseas: Record<string, CountryRate> = {};
    for (const c of overseasCountries) {
      const rate = parseRate(v.overseas?.[c.code], null);
      if (rate) overseas[c.code] = rate;
    }
    return { ...sg, overseas };
  } catch {
    // Before migration 013 runs there is no settings table.
    return defaultDelivery;
  }
}

export async function writeDelivery(d: DeliverySettings) {
  await getPool().query(
    `INSERT INTO store_setting (key, value, updated_at) VALUES ('delivery', $1, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [JSON.stringify(d)],
  );
}
