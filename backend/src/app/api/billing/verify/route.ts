import { NextResponse } from "next/server";
import { z } from "zod";
import { authDevice } from "@/lib/auth";
import { addTopup, setPro } from "@/lib/credits";
import { HttpError, handle, parseBody, rateLimit } from "@/lib/http";
import { recordPayment } from "@/lib/payments";
import { getPricing } from "@/lib/pricing";
import { rzp, verifyPayment } from "@/lib/razorpay";

const schema = z.object({
  paymentId: z.string().min(5).max(80),
  orderId: z.string().min(5).max(80).optional(),
  subscriptionId: z.string().min(5).max(80).optional(),
  signature: z.string().min(10).max(200),
});

/** The app calls this after Razorpay's checkout succeeds. The signature proves the payment, then credits are applied (once, keyed by payment id). */
export const POST = handle(async (req) => {
  const d = await authDevice(req);
  await rateLimit(`verify:${d._id}`, 20);
  const b = await parseBody(req, schema);
  if (!b.orderId === !b.subscriptionId) throw new HttpError(400, "Send an order or a subscription id", "bad_request");
  if (!verifyPayment({ paymentId: b.paymentId, orderId: b.orderId, subscriptionId: b.subscriptionId }, b.signature)) {
    throw new HttpError(400, "Payment signature didn't match", "bad_signature");
  }
  const pricing = await getPricing();

  if (b.orderId) {
    const order = await rzp<{ notes?: { deviceId?: string; pack?: string }; amount: number; currency: string }>(`/orders/${b.orderId}`);
    if (order.notes?.deviceId !== d._id) throw new HttpError(403, "That payment belongs to another device", "forbidden");
    const pack = pricing.topups[order.notes?.pack as "s" | "m" | "l"];
    if (!pack) throw new HttpError(400, "Unknown top-up pack", "bad_request");
    const fresh = await recordPayment({ _id: b.paymentId, deviceId: d._id, kind: "topup", amount: order.amount / 100, currency: order.currency, credits: pack.credits, ts: new Date() });
    if (fresh) await addTopup(d._id, pack.credits);
    return NextResponse.json({ ok: true, kind: "topup", credits: pack.credits });
  }

  const sub = await rzp<{ id: string; notes?: { deviceId?: string }; current_end?: number | null }>(`/subscriptions/${b.subscriptionId}`);
  if (sub.notes?.deviceId !== d._id) throw new HttpError(403, "That subscription belongs to another device", "forbidden");
  const pay = await rzp<{ amount: number; currency: string }>(`/payments/${b.paymentId}`);
  const fresh = await recordPayment({ _id: b.paymentId, deviceId: d._id, kind: "subscription", amount: pay.amount / 100, currency: pay.currency, ts: new Date() });
  await setPro(d._id, { status: "active", razorpaySubscriptionId: sub.id, currentPeriodEnd: sub.current_end ? new Date(sub.current_end * 1000) : undefined }, fresh);
  return NextResponse.json({ ok: true, kind: "subscription" });
});
