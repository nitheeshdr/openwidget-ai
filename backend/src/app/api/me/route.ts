import { NextResponse } from "next/server";
import { authDevice } from "@/lib/auth";
import { publicCredits } from "@/lib/credits";
import { COUNTRIES, quoteFor } from "@/lib/countries";
import { collections } from "@/lib/db";
import { handle } from "@/lib/http";
import { getPricing } from "@/lib/pricing";
import { cancelSubscription, razorpayConfigured } from "@/lib/razorpay";

export const GET = handle(async (req) => {
  const d = await authDevice(req);
  const pricing = await getPricing();
  return NextResponse.json({
    deviceId: d._id,
    plan: d.plan,
    credits: publicCredits(d),
    subscription: d.subscription
      ? { status: d.subscription.status, currentPeriodEnd: d.subscription.currentPeriodEnd ?? null, cancelAtPeriodEnd: !!d.subscription.cancelAtPeriodEnd }
      : null,
    maxWidgets: pricing.plans[d.plan].maxWidgets,
    serverAi: !!process.env.NVIDIA_API_KEY,
    billingLive: razorpayConfigured(),
    pricing,
    country: d.country ?? null,
    quote: quoteFor(pricing, d.country),
    countries: COUNTRIES,
  });
});

/** Delete all data for this device (privacy / "reset my data"). */
export const DELETE = handle(async (req) => {
  const d = await authDevice(req);
  const subId = d.subscription?.razorpaySubscriptionId;
  if (razorpayConfigured() && subId && d.plan === "pro") await cancelSubscription(subId, false).catch(() => undefined);
  const { devices, events, usage } = await collections();
  await Promise.all([
    devices.deleteOne({ _id: d._id }),
    events.deleteMany({ deviceId: d._id }),
    usage.deleteMany({ deviceId: d._id }),
  ]);
  return NextResponse.json({ ok: true });
});
