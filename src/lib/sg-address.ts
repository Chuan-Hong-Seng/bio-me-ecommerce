/*
 * Singapore phone, unit number and address rules, shared by the checkout form,
 * the profile form and the server actions that save them.
 */

/** Returns "+65 9123 4567" for a valid Singapore number, or null. Accepts spaces, dashes and an optional +65 / 65. */
export function normalizePhone(raw: string): string | null {
  let digits = raw.replace(/[\s()-]/g, "");
  if (digits.startsWith("+65")) digits = digits.slice(3);
  else if (digits.startsWith("65") && digits.length === 10) digits = digits.slice(2);
  // Mobiles start with 8 or 9, landlines with 6, and some VoIP lines with 3.
  if (!/^[3689]\d{7}$/.test(digits)) return null;
  return `+65 ${digits.slice(0, 4)} ${digits.slice(4)}`;
}

/** The 8 local digits of a saved number, for the input that sits after a fixed "+65". */
export function localPhone(saved: string): string {
  const n = normalizePhone(saved);
  return n ? n.slice(4).replace(" ", "") : saved.replace(/^\+?65(?=\d{8}$)/, "");
}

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
