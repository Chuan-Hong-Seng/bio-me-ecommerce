/*
 * Phone numbers for the countries we sell to. Shared by the checkout form, the
 * profile form and the server actions, so the browser and server agree.
 * Numbers are saved as "+<dial code> <local digits>", e.g. "+65 9123 4567".
 */

export type PhoneCountry = {
  code: string;
  name: string;
  dial: string;
  flag: string;
  /** Local number without the leading trunk 0. */
  pattern: RegExp;
  example: string;
  /** What the error message says a valid number looks like. */
  rule: string;
};

export const phoneCountries: PhoneCountry[] = [
  { code: "SG", name: "Singapore", dial: "65", flag: "🇸🇬", pattern: /^[3689]\d{7}$/, example: "9123 4567", rule: "8 digits starting with 8, 9, 6 or 3" },
  { code: "MY", name: "Malaysia", dial: "60", flag: "🇲🇾", pattern: /^[1-9]\d{7,9}$/, example: "12 345 6789", rule: "9 to 10 digits, e.g. 12 345 6789" },
  { code: "ID", name: "Indonesia", dial: "62", flag: "🇮🇩", pattern: /^[2-9]\d{7,11}$/, example: "812 3456 7890", rule: "9 to 12 digits, e.g. 812 3456 7890" },
  { code: "TH", name: "Thailand", dial: "66", flag: "🇹🇭", pattern: /^[2-9]\d{7,8}$/, example: "81 234 5678", rule: "8 to 9 digits, e.g. 81 234 5678" },
  { code: "VN", name: "Vietnam", dial: "84", flag: "🇻🇳", pattern: /^[1-9]\d{8,9}$/, example: "91 234 5678", rule: "9 to 10 digits, e.g. 91 234 5678" },
  { code: "MM", name: "Myanmar", dial: "95", flag: "🇲🇲", pattern: /^[1-9]\d{6,9}$/, example: "91 234 5678", rule: "7 to 10 digits, e.g. 91 234 5678" },
  { code: "BN", name: "Brunei", dial: "673", flag: "🇧🇳", pattern: /^[2-8]\d{6}$/, example: "712 3456", rule: "7 digits, e.g. 712 3456" },
  { code: "PH", name: "Philippines", dial: "63", flag: "🇵🇭", pattern: /^[2-9]\d{7,9}$/, example: "917 123 4567", rule: "10 digits for mobiles, e.g. 917 123 4567" },
  { code: "KH", name: "Cambodia", dial: "855", flag: "🇰🇭", pattern: /^[1-9]\d{7,8}$/, example: "1234 5678", rule: "8 to 9 digits, e.g. 1234 5678" },
  { code: "LA", name: "Laos", dial: "856", flag: "🇱🇦", pattern: /^[2-9]\d{7,9}$/, example: "202 345 6789", rule: "8 to 10 digits, e.g. 202 345 6789" },
];

export const defaultPhoneCountry = phoneCountries[0];

export const phoneCountry = (code: string | null | undefined) => phoneCountries.find((c) => c.code === code) ?? defaultPhoneCountry;

/** Local digits as typed, minus spaces, the country's dial code and a leading trunk 0. */
function localDigits(raw: string, c: PhoneCountry) {
  let d = raw.replace(/[\s()-]/g, "").replace(/^00/, "+");
  if (d.startsWith(`+${c.dial}`)) d = d.slice(c.dial.length + 1);
  else if (d.startsWith(c.dial) && !c.pattern.test(d)) d = d.slice(c.dial.length);
  return d.replace(/^0+/, "");
}

/** Digit groups by length: 8 → "9123 4567", 9 → "12 345 6789", 10 → "917 123 4567". */
const groups: Record<number, number[]> = { 7: [3, 4], 8: [4, 4], 9: [2, 3, 4], 10: [3, 3, 4], 11: [3, 4, 4], 12: [3, 4, 5] };

function group(d: string) {
  const sizes = groups[d.length];
  if (!sizes) return d;
  let i = 0;
  return sizes.map((n) => d.slice(i, (i += n))).join(" ");
}

/** "+60 12 345 6789" for a valid number in that country, or null. */
export function normalizePhone(raw: string, countryCode = "SG"): string | null {
  const c = phoneCountry(countryCode);
  const d = localDigits(raw, c);
  return c.pattern.test(d) ? `+${c.dial} ${group(d)}` : null;
}

/** A full number typed in one box ("+60 12…"): the country comes from the dial code, else Singapore. */
export function normalizeAnyPhone(raw: string): string | null {
  const plus = raw.trim().replace(/^00/, "+");
  if (plus.startsWith("+")) {
    // Longest dial code first, so +673 isn't read as +67…
    const c = [...phoneCountries].sort((a, b) => b.dial.length - a.dial.length).find((x) => plus.replace(/[\s()-]/g, "").startsWith(`+${x.dial}`));
    return c ? normalizePhone(plus, c.code) : null;
  }
  return normalizePhone(raw, "SG");
}

/** Splits a saved number into its country and local part, for the checkout's dropdown and input. */
export function splitPhone(saved: string): { country: string; local: string } {
  const n = normalizeAnyPhone(saved);
  if (!n) return { country: defaultPhoneCountry.code, local: saved.replace(/^\+?65(?=\d{8}$)/, "") };
  const c = phoneCountries.find((x) => n.startsWith(`+${x.dial} `))!;
  return { country: c.code, local: n.slice(c.dial.length + 2) };
}
