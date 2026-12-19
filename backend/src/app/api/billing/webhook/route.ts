import { NextResponse } from "next/server";
import { addTopup, setFree, setPro } from "@/lib/credits";
import { collections } from "@/lib/db";
import { recordPayment } from "@/lib/payments";
import { HttpError, handle } from "@/lib/http";
import { verifyWebhook } from "@/lib/razorpay";

const date = (ts?: number | null) => (ts ? new Date(ts * 1000) : undefined);

/** Razorpay dashboard → Webhooks: URL = <APP_URL>/api/billing/webhook, secret = RAZORPAY_WEBHOOK_SECRET.
 *  Events: payment_link.paid, order.paid, subscription.activated, subscription.charged, subscription.cancelled, subscription.completed, subscription.halted. */
export const POST = handle(async (req) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const sig = req.headers.get("x-razorpay-signature");
  if (!secret || !sig) throw new HttpError(400, "Webhook not configured");
  const raw = await req.text();
  if (!verifyWebhook(raw, sig, secret)) throw new HttpError(400, "Bad signature");

  const event = JSON.parse(raw) as { event: string; payload: Record<string, { entity: any }> };
  const { devices } = await collections();
  const sub = event.payload.subscription?.entity;
  const pay = event.payload.payment?.entity;

  const deviceOfSub = async () => {
    const d = sub?.id ? await devices.findOne({ "subscription.razorpaySubscriptionId": sub.id }) : null;
    return d?._id ?? (sub?.notes?.deviceId as string | undefined);
  };

  switch (event.event) {
    case "payment_link.paid": {
      const link = event.payload.payment_link?.entity;
      const deviceId = link?.notes?.deviceId as string | undefined;
      const pack = link?.notes?.pack as string | undefined;
      if (!deviceId || !pay) break;
      const { getPricing } = await import("@/lib/pricing");
      const t = (await getPricing()).topups[pack as "s" | "m" | "l"];
      if (!t) break;
      const fresh = await recordPayment({ _id: pay.id, deviceId, kind: "topup", amount: pay.amount / 100, currency: pay.currency, credits: t.credits, ts: new Date() });
      if (fresh) await addTopup(deviceId, t.credits);
      break;
    }
    case "order.paid": {
      // Backup for the in-app SDK flow, in case the app was closed before it could verify.
      const order = event.payload.order?.entity;
      const deviceId = order?.notes?.deviceId as string | undefined;
      const pack = order?.notes?.pack as string | undefined;
      if (!deviceId || !pay || order?.notes?.kind !== "topup") break;
      const { getPricing } = await import("@/lib/pricing");
      const t = (await getPricing()).topups[pack as "s" | "m" | "l"];
      if (!t) break;
      const fresh = await recordPayment({ _id: pay.id, deviceId, kind: "topup", amount: pay.amount / 100, currency: pay.currency, credits: t.credits, ts: new Date() });
      if (fresh) await addTopup(deviceId, t.credits);
      break;
    }
    case "subscription.activated": {
      const deviceId = await deviceOfSub();
      if (deviceId) await setPro(deviceId, { status: "active", razorpaySubscriptionId: sub.id, currentPeriodEnd: date(sub.current_end) }, false);
      break;
    }
    case "subscription.charged": {
      const deviceId = await deviceOfSub();
      if (!deviceId || !pay) break;
      const fresh = await recordPayment({ _id: pay.id, deviceId, kind: "subscription", amount: pay.amount / 100, currency: pay.currency, ts: new Date() });
      // Each paid cycle refills the monthly allowance. Duplicates are skipped via the payment id.
      if (fresh) await setPro(deviceId, { status: "active", razorpaySubscriptionId: sub.id, currentPeriodEnd: date(sub.current_end) }, true);
      break;
    }
    case "subscription.cancelled":
    case "subscription.completed":
    case "subscription.halted":
    case "subscription.expired": {
      const deviceId = await deviceOfSub();
      if (deviceId) await setFree(deviceId, event.event.replace("subscription.", ""));
      break;
    }
  }
  return NextResponse.json({ received: true });
});
