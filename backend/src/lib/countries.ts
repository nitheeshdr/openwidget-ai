import type { Pricing } from "./plans";

/** Currencies we charge in. Razorpay needs international currencies enabled on the account (Dashboard → Settings → International Payments). */
export const RATES_FROM_INR: Record<string, number> = {
  INR: 1,
  USD: 1 / 83,
  EUR: 1 / 90,
  GBP: 1 / 105,
  AUD: 1 / 55,
  CAD: 1 / 61,
  SGD: 1 / 62,
  AED: 1 / 22.6,
};

export const COUNTRIES: { code: string; name: string; currency: string }[] = [
  { code: "IN", name: "India", currency: "INR" },
  { code: "US", name: "United States", currency: "USD" },
  { code: "GB", name: "United Kingdom", currency: "GBP" },
  { code: "CA", name: "Canada", currency: "CAD" },
  { code: "AU", name: "Australia", currency: "AUD" },
  { code: "NZ", name: "New Zealand", currency: "USD" },
  { code: "SG", name: "Singapore", currency: "SGD" },
  { code: "AE", name: "United Arab Emirates", currency: "AED" },
  { code: "SA", name: "Saudi Arabia", currency: "USD" },
  { code: "DE", name: "Germany", currency: "EUR" },
  { code: "FR", name: "France", currency: "EUR" },
  { code: "ES", name: "Spain", currency: "EUR" },
  { code: "IT", name: "Italy", currency: "EUR" },
  { code: "NL", name: "Netherlands", currency: "EUR" },
  { code: "IE", name: "Ireland", currency: "EUR" },
  { code: "PT", name: "Portugal", currency: "EUR" },
  { code: "BE", name: "Belgium", currency: "EUR" },
  { code: "AT", name: "Austria", currency: "EUR" },
  { code: "FI", name: "Finland", currency: "EUR" },
  { code: "GR", name: "Greece", currency: "EUR" },
  { code: "SE", name: "Sweden", currency: "EUR" },
  { code: "NO", name: "Norway", currency: "EUR" },
  { code: "DK", name: "Denmark", currency: "EUR" },
  { code: "CH", name: "Switzerland", currency: "EUR" },
  { code: "PL", name: "Poland", currency: "EUR" },
  { code: "JP", name: "Japan", currency: "USD" },
  { code: "KR", name: "South Korea", currency: "USD" },
  { code: "HK", name: "Hong Kong", currency: "USD" },
  { code: "MY", name: "Malaysia", currency: "USD" },
  { code: "TH", name: "Thailand", currency: "USD" },
  { code: "ID", name: "Indonesia", currency: "USD" },
  { code: "PH", name: "Philippines", currency: "USD" },
  { code: "VN", name: "Vietnam", currency: "USD" },
  { code: "LK", name: "Sri Lanka", currency: "USD" },
  { code: "BD", name: "Bangladesh", currency: "USD" },
  { code: "NP", name: "Nepal", currency: "USD" },
  { code: "PK", name: "Pakistan", currency: "USD" },
  { code: "ZA", name: "South Africa", currency: "USD" },
  { code: "NG", name: "Nigeria", currency: "USD" },
  { code: "KE", name: "Kenya", currency: "USD" },
  { code: "EG", name: "Egypt", currency: "USD" },
  { code: "BR", name: "Brazil", currency: "USD" },
  { code: "MX", name: "Mexico", currency: "USD" },
  { code: "AR", name: "Argentina", currency: "USD" },
  { code: "CL", name: "Chile", currency: "USD" },
  { code: "CO", name: "Colombia", currency: "USD" },
  { code: "TR", name: "Turkey", currency: "USD" },
  { code: "IL", name: "Israel", currency: "USD" },
  { code: "OTHER", name: "Other country", currency: "USD" },
];

export const DEFAULT_COUNTRY = "IN";

export const countryOf = (code?: string | null) => COUNTRIES.find((c) => c.code === code) ?? COUNTRIES.find((c) => c.code === DEFAULT_COUNTRY)!;

/** Friendly price ending: whole-number prices stay as they are (INR), others end in .99. */
function localise(inr: number, currency: string) {
  if (currency === "INR") return inr;
  const v = inr * RATES_FROM_INR[currency];
  return v < 1 ? Math.round(v * 100) / 100 : Math.max(0.99, Math.round(v) - 0.01);
}

/** Prices for a country. The admin-set INR prices are the source of truth; other currencies are derived from them. */
export function quoteFor(pricing: Pricing, code?: string | null) {
  const country = countryOf(code);
  const currency = pricing.currency === "INR" && RATES_FROM_INR[country.currency] ? country.currency : pricing.currency;
  const conv = (inr: number) => (pricing.currency === "INR" ? Math.round(localise(inr, currency) * 100) / 100 : inr);
  return {
    country: country.code,
    currency,
    pro: conv(pricing.plans.pro.price),
    topups: { s: conv(pricing.topups.s.price), m: conv(pricing.topups.m.price), l: conv(pricing.topups.l.price) },
  };
}
