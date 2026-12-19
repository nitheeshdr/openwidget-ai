import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { collections } from "@/lib/db";
import { handle } from "@/lib/http";
import { getPricing } from "@/lib/pricing";
import { appUrl, razorpayConfigured, razorpayMode } from "@/lib/razorpay";

/** Everything the admin Billing tab needs in one call. */
export const GET = handle(async (req) => {
  requireAdmin(req);
  const { devices, payments } = await collections();
  const since = new Date(Date.now() - 30 * 864e5);
  const [pricing, subscribers, recent, totals] = await Promise.all([
    getPricing(),
    devices.find({ $or: [{ plan: "pro" }, { "subscription.razorpaySubscriptionId": { $exists: true } }] }, { projection: { tokenHash: 0 } }).sort({ lastSeenAt: -1 }).limit(200).toArray(),
    payments.find().sort({ ts: -1 }).limit(100).toArray(),
    payments
      .aggregate([
        { $match: { ts: { $gte: since } } },
        { $group: { _id: "$kind", amount: { $sum: { $ifNull: ["$amount", "$amountUsd"] } }, n: { $sum: 1 } } },
      ])
      .toArray(),
  ]);
  const key = process.env.RAZORPAY_KEY_ID ?? "";
  return NextResponse.json({
    razorpay: {
      configured: razorpayConfigured(),
      mode: razorpayMode(),
      keyId: key ? `${key.slice(0, 9)}…${key.slice(-4)}` : null,
      webhookSecretSet: !!process.env.RAZORPAY_WEBHOOK_SECRET,
      webhookUrl: `${appUrl()}/api/billing/webhook`,
      fakeBilling: process.env.DEV_FAKE_BILLING === "1",
    },
    pricing,
    subscribers,
    payments: recent,
    totals,
    mrr: subscribers.filter((s) => s.plan === "pro" && s.subscription?.status === "active").length * pricing.plans.pro.price,
  });
});
