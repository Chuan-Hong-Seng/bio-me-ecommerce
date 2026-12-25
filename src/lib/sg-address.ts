/*
 * Singapore unit number and address rules (phone numbers live in phone.ts), shared by the checkout form,
 * the profile form and the server actions that save them.
 */

/**
 * Returns "#05-67" for "#05-67", "05-67", "5-67" or "#5 - 67a"; "" for an empty value
 * (landed homes); null when it doesn't look like a unit number.
 */
export function normalizeUnit(raw: string): string | null {
  const v = raw.trim();
  if (!v) return "";
  const m = /^#?\s*(\d{1,3})\s*-\s*(\d{1,5})\s*([a-z])?$/i.exec(v);
  if (!m) return null;
  return `#${m[1].padStart(2, "0")}-${m[2]}${(m[3] ?? "").toUpperCase()}`;
}

export type Shipping = { name: string; phone: string; address: string; unit?: string; postalCode: string };

/** Address lines for display: "123 Tampines St 11, #05-67" then "Singapore 521123". */
export function addressLines(s: Partial<Shipping>): string[] {
  const street = [s.address, s.unit].filter(Boolean).join(", ");
  return [street, s.postalCode ? `Singapore ${s.postalCode}` : ""].filter(Boolean);
}
