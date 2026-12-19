import crypto from "node:crypto";
import { HttpError } from "./http";

export const appUrl = () => process.env.APP_URL ?? "http://localhost:3000";

export const razorpayConfigured = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
export const razorpayMode = () => (process.env.RAZORPAY_KEY_ID?.startsWith("rzp_live_") ? "live" : "test");

/** Thin Razorpay REST client (no SDK needed). */
export async function rzp<T = any>(path: string, method: "GET" | "POST" = "GET", body?: unknown): Promise<T> {
  if (!razorpayConfigured()) throw new HttpError(503, "Billing isn't configured yet", "no_billing");
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const r = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error("razorpay", path, j);
    throw new HttpError(502, j?.error?.description ?? "Payment provider error", "provider_error");
  }
  return j as T;
}

/** Webhook check: HMAC-SHA256 of the raw body with the webhook secret, compared in constant time. */
export function verifyWebhook(raw: string, signature: string, secret: string) {
  const want = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(want);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const razorpayKeyId = () => process.env.RAZORPAY_KEY_ID ?? "";

/** Checks the signature Razorpay's SDK returns after a payment: HMAC-SHA256 with the key secret. */
export function verifyPayment(parts: { paymentId: string; orderId?: string; subscriptionId?: string }, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const body = parts.orderId ? `${parts.orderId}|${parts.paymentId}` : `${parts.paymentId}|${parts.subscriptionId}`;
  const want = crypto.createHmac("sha256", secret).update(body).digest("hex");
  const a = Buffer.from(want);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Cancels a subscription. atCycleEnd keeps Pro until the paid period ends. */
export async function cancelSubscription(id: string, atCycleEnd: boolean) {
  await rzp(`/subscriptions/${id}/cancel`, "POST", { cancel_at_cycle_end: atCycleEnd ? 1 : 0 });
}
