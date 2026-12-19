import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { addTopup, setFree, setPro } from "@/lib/credits";
import { collections } from "@/lib/db";
import { HttpError, handle, parseBody } from "@/lib/http";
import { cancelSubscription, razorpayConfigured } from "@/lib/razorpay";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("grant_pro"), days: z.number().int().min(1).max(365).default(30) }),
  z.object({ action: z.literal("revoke_pro") }),
  z.object({ action: z.literal("add_credits"), amount: z.number().int().min(1).max(100000) }),
]);

export const GET = handle(async (req, ctx: { params: Promise<{ id: string }> }) => {
  requireAdmin(req);
  const { id } = await ctx.params;
  const { devices, usage, events, payments } = await collections();
  const device = await devices.findOne({ _id: id }, { projection: { tokenHash: 0 } });
  if (!device) throw new HttpError(404, "Device not found");
  const [recentUsage, recentEvents, pays, totals] = await Promise.all([
    usage.find({ deviceId: id }).sort({ ts: -1 }).limit(15).toArray(),
    events.find({ deviceId: id }).sort({ ts: -1 }).limit(25).toArray(),
    payments.find({ deviceId: id }).sort({ ts: -1 }).limit(15).toArray(),
    usage.aggregate([{ $match: { deviceId: id } }, { $group: { _id: null, calls: { $sum: 1 }, tokensIn: { $sum: "$tokensIn" }, tokensOut: { $sum: "$tokensOut" }, credits: { $sum: "$credits" } } }]).toArray(),
  ]);
  return NextResponse.json({ device, recentUsage, recentEvents, payments: pays, totals: totals[0] ?? { calls: 0, tokensIn: 0, tokensOut: 0, credits: 0 } });
});

export const POST = handle(async (req, ctx: { params: Promise<{ id: string }> }) => {
  requireAdmin(req);
  const { id } = await ctx.params;
  const { devices } = await collections();
  const d = await devices.findOne({ _id: id });
  if (!d) throw new HttpError(404, "Device not found");
  const body = await parseBody(req, schema);

  if (body.action === "grant_pro") {
    await setPro(
      id,
      { ...d.subscription, status: "active", currentPeriodEnd: new Date(Date.now() + body.days * 864e5) },
      true,
    );
  } else if (body.action === "revoke_pro") {
    const subId = d.subscription?.razorpaySubscriptionId;
    if (razorpayConfigured() && subId) await cancelSubscription(subId, false).catch(() => undefined);
    await setFree(id, "canceled");
  } else {
    await addTopup(id, body.amount);
  }
  return NextResponse.json({ device: await devices.findOne({ _id: id }, { projection: { tokenHash: 0 } }) });
});
