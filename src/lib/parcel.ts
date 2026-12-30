/**
 * Parcel weight and SingPost overseas postage.
 * Rates are from the SingPost rate calculator for a tracked package, checked 29 Dec 2026.
 * Safe to import from client components.
 */
import { deliveryCountry } from "./countries";

/** Checkout never prices more than this many of one product. */
export const MAX_LINE_QTY = 20;

/** Heaviest overseas parcel SingPost quoted a package service for. */
export const MAX_OVERSEAS_GRAMS = 20_000;

type Band = { maxGrams: number; fee: number; eta: string };

const saverMyBn: Band[] = [
  { maxGrams: 500, fee: 9.3, eta: "" },
  { maxGrams: 1000, fee: 13.7, eta: "" },
  { maxGrams: 2000, fee: 23.6, eta: "" },
];

const saverAsia: Band[] = [
  { maxGrams: 500, fee: 16.1, eta: "" },
  { maxGrams: 1000, fee: 26.1, eta: "" },
  { maxGrams: 2000, fee: 48.6, eta: "" },
];

/** Speedpost Saver, used up to 2 kg. ETA comes from Admin → Delivery. */
const saverByCountry: Record<string, Band[]> = {
  MY: saverMyBn,
  BN: saverMyBn,
  ID: saverAsia,
  TH: saverAsia,
  VN: saverAsia,
  MM: saverAsia,
  PH: saverAsia,
  KH: saverAsia,
  LA: saverAsia,
};

const economy = (eta: string, five: number, ten: number, twenty: number | null): Band[] => {
  const bands: Band[] = [
    { maxGrams: 5000, fee: five, eta },
    { maxGrams: 10_000, fee: ten, eta },
  ];
  if (twenty !== null) bands.push({ maxGrams: 20_000, fee: twenty, eta });
  return bands;
};

/**
 * Over 2 kg, Saver is not offered. Use the cheapest tracked package service:
 * Economy where SingPost offers it, otherwise Priority.
 */
const heavyByCountry: Record<string, Band[]> = {
  MY: economy("about 30 working days", 26, 43, 66),
  BN: [
    { maxGrams: 5000, fee: 123, eta: "7 working days" },
    { maxGrams: 10_000, fee: 182, eta: "7 working days" },
    { maxGrams: 20_000, fee: 278, eta: "7 working days" },
  ],
  ID: economy("about 35 working days", 37, 64, 106),
  TH: economy("about 25 working days", 37, 64, 106),
  VN: economy("about 45 working days", 37, 64, 106),
  MM: [
    ...economy("about 40 working days", 37, 64, null),
    { maxGrams: 20_000, fee: 278, eta: "11 working days" },
  ],
  PH: economy("about 30 working days", 37, 64, 106),
  KH: economy("about 45 working days", 37, 64, 106),
  LA: economy("about 45 working days", 37, 64, 106),
};

export type ParcelProduct = { slug: string; size: string; format: string; weightGrams?: number | null };

/** Net contents in grams, from the size text or the known melatonin label. */
export function netGrams(product: Pick<ParcelProduct, "slug" | "size">) {
  const match = product.size.match(/(\d+(?:\.\d+)?)\s*g\b/i);
  if (match) return Math.round(Number(match[1]));
  if (product.slug === "melatonin-gummies") return 180;
  return 0;
}

/** Packed weight of one unit. Admin weight wins; otherwise estimate bottle or tub weight. */
export function packedUnitGrams(product: ParcelProduct) {
  if (product.weightGrams && product.weightGrams > 0) return product.weightGrams;
  const net = netGrams(product);
  if (!net) return 250;
  return net + (/powder/i.test(product.format) ? 80 : 40);
}

/** Outer box and padding, heavier as the order grows. */
function packagingGrams(units: number) {
  if (units <= 1) return 80;
  if (units <= 2) return 120;
  if (units <= 4) return 180;
  if (units <= 8) return 250;
  return 350;
}

/** Parcel weight for a cart, capping each line the same way checkout does. */
export function parcelGrams(lines: { product: ParcelProduct; qty: number }[]) {
  let goods = 0;
  let units = 0;
  for (const line of lines) {
    const qty = Math.min(MAX_LINE_QTY, Math.max(0, Math.floor(line.qty)));
    if (!qty) continue;
    goods += packedUnitGrams(line.product) * qty;
    units += qty;
  }
  return units ? goods + packagingGrams(units) : 0;
}

export type OverseasQuote = { fee: number; eta: string; saver: boolean };

/** SingPost fee for an overseas parcel, or null when the parcel is too heavy to send. */
export function overseasQuote(country: string, grams: number): OverseasQuote | null {
  if (grams <= 0 || grams > MAX_OVERSEAS_GRAMS) return null;
  const bands = grams <= 2000 ? saverByCountry[country] : heavyByCountry[country];
  const band = bands?.find((b) => grams <= b.maxGrams);
  if (!band) return null;
  return { fee: band.fee, eta: band.eta, saver: grams <= 2000 };
}

export function tooHeavyMessage(country: string) {
  return `This order is too heavy to send to ${deliveryCountry(country).name}. Please reduce the quantity.`;
}
