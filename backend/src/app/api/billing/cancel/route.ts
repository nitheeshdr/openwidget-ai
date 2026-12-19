import { NextResponse } from "next/server";
import { authDevice } from "@/lib/auth";
import { collections } from "@/lib/db";
import { HttpError, handle } from "@/lib/http";
import { cancelSubscription } from "@/lib/razorpay";

/** Stops renewal. Pro stays until the paid period ends, then the webhook downgrades the device. */
export const POST = handle(async (req) => {
  const d = await authDevice(req);
  const id = d.subscription?.razorpaySubscriptionId;
  if (d.plan !== "pro" || !id) throw new HttpError(404, "No active subscription", "no_subscription");
  await cancelSubscription(id, true);
  const { devices } = await collections();
  await devices.updateOne({ _id: d._id }, { $set: { "subscription.cancelAtPeriodEnd": true } });
  return NextResponse.json({ ok: true });
});
