/* Reads and writes the delivery settings. Server-only. */
import { getPool } from "./db";
import { defaultDelivery, type DeliverySettings } from "./delivery-rules";

/** The current delivery settings, straight from the database (never cached). */
export async function readDelivery(): Promise<DeliverySettings> {
  try {
    const { rows } = await getPool().query("SELECT value FROM store_setting WHERE key = 'delivery'");
    const v = rows[0]?.value as Partial<DeliverySettings> | undefined;
    if (!v) return defaultDelivery;
    const fee = Number(v.fee);
    const freeOver = v.freeOver === null || v.freeOver === undefined ? null : Number(v.freeOver);
    return {
      fee: Number.isFinite(fee) && fee >= 0 ? fee : defaultDelivery.fee,
      freeOver: freeOver !== null && Number.isFinite(freeOver) && freeOver > 0 ? freeOver : null,
    };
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
