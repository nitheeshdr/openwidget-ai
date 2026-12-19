import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { collections } from "@/lib/db";
import { handle } from "@/lib/http";

const DAY = 864e5;

export const GET = handle(async (req) => {
  requireAdmin(req);
  const { devices, events, usage, payments } = await collections();
  const now = Date.now();
  const since = (days: number) => new Date(now - days * DAY);
  const dayFmt = { $dateToString: { format: "%Y-%m-%d", date: "$ts" } };

  const [
    totalDevices, dau, wau, mau, proDevices,
    newByDay, activeByDay, eventsByType, usageByDay, usageTotals, byokShare,
    revenueByDay, revenueTotals, platforms,
  ] = await Promise.all([
    devices.countDocuments(),
    devices.countDocuments({ lastSeenAt: { $gte: since(1) } }),
    devices.countDocuments({ lastSeenAt: { $gte: since(7) } }),
    devices.countDocuments({ lastSeenAt: { $gte: since(30) } }),
    devices.countDocuments({ plan: "pro" }),
    devices
      .aggregate([
        { $match: { createdAt: { $gte: since(14) } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, n: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ])
      .toArray(),
    events
      .aggregate([
        { $match: { ts: { $gte: since(14) } } },
        { $group: { _id: { day: dayFmt, d: "$deviceId" } } },
        { $group: { _id: "$_id.day", n: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ])
      .toArray(),
    events
      .aggregate([
        { $match: { ts: { $gte: since(7) } } },
        { $group: { _id: "$type", n: { $sum: 1 } } },
        { $sort: { n: -1 } },
        { $limit: 20 },
      ])
      .toArray(),
    usage
      .aggregate([
        { $match: { ts: { $gte: since(14) } } },
        { $group: { _id: dayFmt, calls: { $sum: 1 }, tokensIn: { $sum: "$tokensIn" }, tokensOut: { $sum: "$tokensOut" } } },
        { $sort: { _id: 1 } },
      ])
      .toArray(),
    usage
      .aggregate([
        { $match: { ts: { $gte: since(30) } } },
        { $group: { _id: "$kind", calls: { $sum: 1 }, tokensIn: { $sum: "$tokensIn" }, tokensOut: { $sum: "$tokensOut" }, credits: { $sum: "$credits" } } },
      ])
      .toArray(),
    usage
      .aggregate([
        { $match: { ts: { $gte: since(30) } } },
        { $group: { _id: "$byok", n: { $sum: 1 } } },
      ])
      .toArray(),
    payments
      .aggregate([
        { $match: { ts: { $gte: since(30) } } },
        { $group: { _id: dayFmt, amount: { $sum: { $ifNull: ["$amount", "$amountUsd"] } } } },
        { $sort: { _id: 1 } },
      ])
      .toArray(),
    payments
      .aggregate([
        { $match: { ts: { $gte: since(30) } } },
        { $group: { _id: "$kind", amount: { $sum: { $ifNull: ["$amount", "$amountUsd"] } }, n: { $sum: 1 } } },
      ])
      .toArray(),
    devices.aggregate([{ $group: { _id: "$platform", n: { $sum: 1 } } }]).toArray(),
  ]);

  return NextResponse.json({
    totals: { devices: totalDevices, dau, wau, mau, pro: proDevices, free: totalDevices - proDevices },
    newByDay, activeByDay, eventsByType, usageByDay, usageTotals, byokShare, revenueByDay, revenueTotals, platforms,
  });
});
