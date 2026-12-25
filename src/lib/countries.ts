/*
 * Delivery countries and their postcode rules, shared by the checkout form, the
 * profile form, the server action and every page that prints an address.
 * Names and flags come from the phone list so the two dropdowns always match.
 */
import { phoneCountries } from "./phone";

type PostcodeRule = { pattern: RegExp; example: string; rule: string; label: string };

const postcodes: Record<string, PostcodeRule> = {
  SG: { pattern: /^\d{6}$/, example: "521123", rule: "6 digits", label: "Postal code" },
  MY: { pattern: /^\d{5}$/, example: "50450", rule: "5 digits", label: "Postcode" },
  ID: { pattern: /^\d{5}$/, example: "10110", rule: "5 digits", label: "Postal code" },
  TH: { pattern: /^\d{5}$/, example: "10110", rule: "5 digits", label: "Postal code" },
  VN: { pattern: /^\d{6}$/, example: "100000", rule: "6 digits", label: "Postal code" },
  MM: { pattern: /^\d{5}$/, example: "11181", rule: "5 digits", label: "Postal code" },
  BN: { pattern: /^[A-Z]{2}\d{4}$/, example: "BS8811", rule: "2 letters and 4 digits, e.g. BS8811", label: "Postcode" },
  PH: { pattern: /^\d{4}$/, example: "1000", rule: "4 digits", label: "ZIP code" },
  KH: { pattern: /^\d{5,6}$/, example: "120101", rule: "5 or 6 digits", label: "Postal code" },
  LA: { pattern: /^\d{5}$/, example: "01000", rule: "5 digits", label: "Postal code" },
};

export type DeliveryCountry = { code: string; name: string; flag: string } & PostcodeRule;

export const deliveryCountries: DeliveryCountry[] = phoneCountries.map(({ code, name, flag }) => ({ code, name, flag, ...postcodes[code] }));

export const defaultCountry = deliveryCountries[0];

/** The country for a saved code; old orders and profiles without one are Singapore. */
export const deliveryCountry = (code: string | null | undefined) => deliveryCountries.find((c) => c.code === code) ?? defaultCountry;

/** Upper-cased and without spaces, e.g. "bs 8811" → "BS8811". */
export const tidyPostcode = (raw: string) => raw.replace(/\s+/g, "").toUpperCase();

export const validPostcode = (raw: string, code: string) => deliveryCountry(code).pattern.test(tidyPostcode(raw));
