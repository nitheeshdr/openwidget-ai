import { NextResponse } from "next/server";
import { z } from "zod";
import { authDevice } from "@/lib/auth";
import { addTopup, setPro } from "@/lib/credits";
import { quoteFor } from "@/lib/countries";
import { collections } from "@/lib/db";
import { APP_NAME } from "@/lib/brand";
import { HttpError, handle, parseBody, rateLimit } from "@/lib/http";
import { money } from "@/lib/plans";
import { getPricing } from "@/lib/pricing";
import { appUrl, razorpayConfigured, razorpayKeyId, rzp } from "@/lib/razorpay";

const schema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("subscription"), native: z.boolean().optional(), country: z.string().max(10).optional() }),
  z.object({ kind: z.literal("topup"), pack: z.enum(["s", "m", "l"]), native: z.boolean().optional(), country: z.string().max(10).optional() }),
]);

/** Razorpay plans are immutable, so one is created (and remembered) per price. */
async function planIdFor(amountMinor: number, currency: string, credits: number) {
  const { settings } = await collections();
  const key = `${amountMinor}-${currency}`;
  const known = (await settings.findOne({ _id: "pricing" }))?.razorpayPlans?.[key];
  if (known) return known;
  const plan = await rzp<{ id: string }>("/plans", "POST", {
    period: "monthly",
    interval: 1,
    item: { name: "OpenWidget AI Pro", description: `${credits} AI credits every month`, amount: amountMinor, currency },
  });
  await settings.updateOne({ _id: "pricing" }, { $set: { [`razorpayPlans.${key}`]: plan.id } }, { upsert: true });
  return plan.id;
}

export const POST = handle(async (req) => {
  const d = await authDevice(req);
  await rateLimit(`checkout:${d._id}`, 10);
  const body = await parseBody(req, schema);
  if (body.kind === "subscription" && d.plan === "pro") {
    throw new HttpError(409, "You're already on Pro", "already_pro");
  }
  const pricing = await getPricing();
  if (!pricing.features[body.kind === "subscription" ? "subscription" : "topup"]) {
    throw new HttpError(403, body.kind === "subscription" ? "Subscriptions are turned off right now" : "Top-ups are turned off right now", "feature_off");
  }
  const { devices, payments } = await collections();
  const quote = quoteFor(pricing, body.country ?? d.country);
  if (quote.country !== d.country) await devices.updateOne({ _id: d._id }, { $set: { country: quote.country } });

  // Dev shortcut so the whole flow is testable without Razorpay keys.
  if (!razorpayConfigured()) {
    if (process.env.DEV_FAKE_BILLING !== "1") throw new HttpError(503, "Billing isn't configured yet", "no_billing");
    if (body.kind === "subscription") {
      await setPro(d._id, { status: "active", currentPeriodEnd: new Date(Date.now() + 30 * 864e5) }, true);
      await payments.insertOne({ _id: `fake_${crypto.randomUUID()}`, deviceId: d._id, kind: "fake", amount: pricing.plans.pro.price, currency: pricing.currency, ts: new Date() });
    } else {
      const pack = pricing.topups[body.pack];
      await addTopup(d._id, pack.credits);
      await payments.insertOne({ _id: `fake_${crypto.randomUUID()}`, deviceId: d._id, kind: "fake", amount: pack.price, currency: pricing.currency, credits: pack.credits, ts: new Date() });
    }
    return NextResponse.json({ fake: true });
  }

  const callback = `${appUrl()}/billing/done?ok=1`;

  if (body.kind === "subscription") {
    const pro = pricing.plans.pro;
    const proMinor = Math.round(quote.pro * 100);
    const planId = await planIdFor(proMinor, quote.currency, pro.monthlyCredits);
    const sub = await rzp<{ id: string; short_url: string }>("/subscriptions", "POST", {
      plan_id: planId,
      total_count: 120,
      customer_notify: 1,
      notes: { deviceId: d._id, kind: "subscription", country: quote.country },
    });
    await devices.updateOne({ _id: d._id }, { $set: { "subscription.razorpaySubscriptionId": sub.id, "subscription.status": d.subscription?.status ?? "created" } });
    if (body.native) {
      return NextResponse.json({ checkout: { keyId: razorpayKeyId(), subscriptionId: sub.id, name: APP_NAME, description: `${pro.name} · ${pro.monthlyCredits} credits a month` } });
    }
    return NextResponse.json({ url: sub.short_url });
  }

  const pack = pricing.topups[body.pack];
  const packMinor = Math.round(quote.topups[body.pack] * 100);
  if (body.native) {
    const order = await rzp<{ id: string }>("/orders", "POST", {
      amount: packMinor,
      currency: quote.currency,
      receipt: `t_${Date.now().toString(36)}`,
      notes: { deviceId: d._id, kind: "topup", pack: body.pack, country: quote.country },
    });
    return NextResponse.json({
      checkout: { keyId: razorpayKeyId(), orderId: order.id, amount: packMinor, currency: quote.currency, name: APP_NAME, description: `${pack.credits} AI credits` },
    });
  }

  const link = await rzp<{ short_url: string }>("/payment_links", "POST", {
    amount: packMinor,
    currency: quote.currency,
    description: `${pack.credits} AI credits (${money(quote.topups[body.pack], quote.currency)})`,
    callback_url: callback,
    callback_method: "get",
    notes: { deviceId: d._id, kind: "topup", pack: body.pack, country: quote.country },
  });
  return NextResponse.json({ url: link.short_url });
});
