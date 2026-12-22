export type PlanId = "free" | "pro";

/** Billing currency. Razorpay accounts are INR by default; other currencies need enabling in the Razorpay dashboard. */
export const CURRENCY = (process.env.BILLING_CURRENCY ?? "INR").toUpperCase();

/** Defaults. The admin panel can override prices and credits (stored in the `settings` collection, see pricing.ts). Prices are in major units (rupees). */
export const PLANS = {
  free: { name: "Free", monthlyCredits: 30, price: 0, maxWidgets: 6 },
  pro: { name: "Pro", monthlyCredits: 1000, price: 399, maxWidgets: 100 },
} as const;

export const TOPUPS = {
  s: { credits: 200, price: 149 },
  m: { credits: 700, price: 499 },
  l: { credits: 2000, price: 1199 },
} as const;

export type TopupId = keyof typeof TOPUPS;

/** Credits charged per AI action. BYOK users are never charged. */
export const COSTS = { chat: 1, widget: 3 } as const;
export type AiKind = keyof typeof COSTS;

export const CREDIT_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

export interface Pricing {
  currency: string;
  plans: Record<PlanId, { name: string; monthlyCredits: number; price: number; maxWidgets: number }>;
  topups: Record<TopupId, { credits: number; price: number }>;
  costs: { chat: number; widget: number };
  /** Admin switches: which ways of paying for AI are offered in the app. */
  features: Features;
}

export interface Features {
  subscription: boolean;
  topup: boolean;
  byok: boolean;
}
export const FEATURES: Features = { subscription: true, topup: true, byok: true };

const SYMBOL: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£", AUD: "A$", CAD: "C$", SGD: "S$", AED: "AED " };
export const money = (amount: number, currency = CURRENCY) => `${SYMBOL[currency] ?? currency + " "}${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
