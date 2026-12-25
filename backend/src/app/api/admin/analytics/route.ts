import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { collections } from "@/lib/db";
import { handle } from "@/lib/http";
import { getPricing } from "@/lib/pricing";

const DAY = 864e5;
const dayStr = (d: Date) => d.toISOString().slice(0, 10);

/** Fills missing days with zero so charts have a continuous axis. */
function fill(rows: object[], days: number, keys: string[]) {
  const map = new Map(rows.map((r) => [(r as { _id: string })._id, r as Record<string, number>]));
  const out: Record<string, number | string>[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = dayStr(new Date(Date.now() - i * DAY));
    const r = map.get(d) ?? {};
    out.push({ day: d, ...Object.fromEntries(keys.map((k) => [k, r[k] ?? 0])) });
  }
  return out;
}

export const GET = handle(async (req) => {
  requireAdmin(req);
  const days = Math.min(Math.max(Number(new URL(req.url).searchParams.get("days")) || 30, 7), 90);
  const { devices, events, usage, payments, clicks } = await collections();
  const now = Date.now();
  const from = new Date(now - days * DAY);
  const prevFrom = new Date(now - 2 * days * DAY);
  const dayOf = (f: string) => ({ $dateToString: { format: "%Y-%m-%d", date: `$${f}` } });
  const range = (f: string, a: Date, b?: Date) => ({ [f]: b ? { $gte: a, $lt: b } : { $gte: a } });

  const distinctActive = async (a: Date, b?: Date) =>
    (await events.aggregate([{ $match: range("ts", a, b) }, { $group: { _id: "$deviceId" } }, { $count: "n" }]).toArray())[0]?.n ?? 0;
  const usageSum = async (a: Date, b?: Date) =>
    (
      await usage
        .aggregate([
          { $match: range("ts", a, b) },
          { $group: { _id: null, calls: { $sum: 1 }, tokens: { $sum: { $add: ["$tokensIn", "$tokensOut"] } }, byok: { $sum: { $cond: ["$byok", 1, 0] } } } },
        ])
        .toArray()
    )[0] ?? { calls: 0, tokens: 0, byok: 0 };
  const paySum = async (a: Date, b?: Date) =>
    (
      await payments
        .aggregate([{ $match: range("ts", a, b) }, { $group: { _id: null, amount: { $sum: { $ifNull: ["$amount", "$amountUsd"] } }, n: { $sum: 1 }, payers: { $addToSet: "$deviceId" } } }])
        .toArray()
    )[0] ?? { amount: 0, n: 0, payers: [] as string[] };

  const clickCounts = async (target: "play" | "apk") => ({
    cur: await clicks.countDocuments({ target, ...range("ts", from) }),
    prev: await clicks.countDocuments({ target, ...range("ts", prevFrom, from) }),
  });
  const [playClicks, apkClicks] = await Promise.all([clickCounts("play"), clickCounts("apk")]);

  const [
    totalDevices, proDevices, newCur, newPrev, actCur, actPrev, useCur, usePrev, payCur, payPrev,
    dau, wau, mau, newByDay, activeByDay, usageByDay, revenueByDay, heat, funnelRaw, payers,
    byKind, byProvider, topUsers, recentPayments, recentEvents, eventTypes, platforms, versions, subStatus,
    lastActive, credits, lowCredit, revByKind,
  ] = await Promise.all([
    devices.countDocuments(),
    devices.countDocuments({ plan: "pro" }),
    devices.countDocuments(range("createdAt", from)),
    devices.countDocuments(range("createdAt", prevFrom, from)),
    distinctActive(from),
    distinctActive(prevFrom, from),
    usageSum(from),
    usageSum(prevFrom, from),
    paySum(from),
    paySum(prevFrom, from),
    devices.countDocuments({ lastSeenAt: { $gte: new Date(now - DAY) } }),
    devices.countDocuments({ lastSeenAt: { $gte: new Date(now - 7 * DAY) } }),
    devices.countDocuments({ lastSeenAt: { $gte: new Date(now - 30 * DAY) } }),
    devices.aggregate([{ $match: range("createdAt", from) }, { $group: { _id: dayOf("createdAt"), n: { $sum: 1 } } }]).toArray(),
    events
      .aggregate([{ $match: range("ts", from) }, { $group: { _id: { d: dayOf("ts"), id: "$deviceId" } } }, { $group: { _id: "$_id.d", n: { $sum: 1 } } }])
      .toArray(),
    usage
      .aggregate([
        { $match: range("ts", from) },
        {
          $group: {
            _id: dayOf("ts"),
            calls: { $sum: 1 },
            tokensIn: { $sum: "$tokensIn" },
            tokensOut: { $sum: "$tokensOut" },
            byok: { $sum: { $cond: ["$byok", 1, 0] } },
            chat: { $sum: { $cond: [{ $eq: ["$kind", "chat"] }, 1, 0] } },
            widget: { $sum: { $cond: [{ $eq: ["$kind", "widget"] }, 1, 0] } },
          },
        },
      ])
      .toArray(),
    payments.aggregate([{ $match: range("ts", from) }, { $group: { _id: dayOf("ts"), amount: { $sum: { $ifNull: ["$amount", "$amountUsd"] } }, n: { $sum: 1 } } }]).toArray(),
    events.aggregate([{ $match: range("ts", from) }, { $group: { _id: { dow: { $dayOfWeek: "$ts" }, h: { $hour: "$ts" } }, n: { $sum: 1 } } }]).toArray(),
    events.aggregate([{ $match: range("ts", from) }, { $group: { _id: { t: "$type", d: "$deviceId" } } }, { $group: { _id: "$_id.t", n: { $sum: 1 } } }]).toArray(),
    payments.aggregate([{ $group: { _id: "$deviceId" } }, { $count: "n" }]).toArray(),
    usage
      .aggregate([
        { $match: range("ts", from) },
        { $group: { _id: "$kind", calls: { $sum: 1 }, tokensIn: { $sum: "$tokensIn" }, tokensOut: { $sum: "$tokensOut" }, credits: { $sum: "$credits" } } },
      ])
      .toArray(),
    usage
      .aggregate([
        { $match: range("ts", from) },
        {
          $group: {
            _id: { $ifNull: ["$provider", "legacy"] },
            calls: { $sum: 1 },
            tokens: { $sum: { $add: ["$tokensIn", "$tokensOut"] } },
            byok: { $sum: { $cond: ["$byok", 1, 0] } },
          },
        },
        { $sort: { calls: -1 } },
      ])
      .toArray(),
    usage
      .aggregate([
        { $match: range("ts", from) },
        {
          $group: {
            _id: "$deviceId",
            calls: { $sum: 1 },
            tokens: { $sum: { $add: ["$tokensIn", "$tokensOut"] } },
            credits: { $sum: "$credits" },
            byok: { $max: "$byok" },
          },
        },
        { $sort: { calls: -1 } },
        { $limit: 10 },
      ])
      .toArray(),
    payments.find().sort({ ts: -1 }).limit(12).toArray(),
    events.find().sort({ ts: -1 }).limit(25).toArray(),
    events.aggregate([{ $match: range("ts", from) }, { $group: { _id: "$type", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 15 }]).toArray(),
    devices.aggregate([{ $group: { _id: { $ifNull: ["$platform", "unknown"] }, n: { $sum: 1 } } }]).toArray(),
    devices.aggregate([{ $group: { _id: { $ifNull: ["$appVersion", "unknown"] }, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 8 }]).toArray(),
    devices.aggregate([{ $group: { _id: { $ifNull: ["$subscription.status", "none"] }, n: { $sum: 1 } } }]).toArray(),
    events.aggregate([{ $match: range("ts", new Date(now - 90 * DAY)) }, { $group: { _id: "$deviceId", last: { $max: "$ts" } } }]).toArray(),
    devices.aggregate([{ $group: { _id: null, topup: { $sum: "$topupCredits" }, monthly: { $sum: "$monthlyCredits" } } }]).toArray(),
    devices.countDocuments({ plan: "free", $expr: { $lte: [{ $add: ["$monthlyCredits", "$topupCredits"] }, 3] } }),
    payments.aggregate([{ $match: range("ts", from) }, { $group: { _id: "$kind", amount: { $sum: { $ifNull: ["$amount", "$amountUsd"] } }, n: { $sum: 1 } } }]).toArray(),
  ]);

  // Rolling retention: share of a cohort whose last activity is >= N days after install.
  const lastMap = new Map(lastActive.map((r) => [r._id as string, (r.last as Date).getTime()]));
  const cohort = await devices.find(range("createdAt", new Date(now - 90 * DAY)), { projection: { createdAt: 1 } }).limit(5000).toArray();
  const Ns = [1, 3, 7, 14, 30];
  const retOf = (list: typeof cohort) =>
    Ns.map((n) => {
      const elig = list.filter((d) => now - d.createdAt.getTime() >= n * DAY);
      const kept = elig.filter((d) => (lastMap.get(d._id) ?? 0) - d.createdAt.getTime() >= n * DAY).length;
      return { n, eligible: elig.length, pct: elig.length ? Math.round((kept / elig.length) * 1000) / 10 : null };
    });
  const cohorts: { week: string; size: number; ret: ReturnType<typeof retOf> }[] = [];
  for (let w = 7; w >= 0; w--) {
    const a = now - (w + 1) * 7 * DAY;
    const b = now - w * 7 * DAY;
    const list = cohort.filter((d) => d.createdAt.getTime() >= a && d.createdAt.getTime() < b);
    cohorts.push({ week: dayStr(new Date(a)), size: list.length, ret: retOf(list) });
  }

  const fcount = (t: string) => funnelRaw.find((r) => r._id === t)?.n ?? 0;
  const funnel = [
    { step: "Installed", n: newCur },
    { step: "Finished onboarding", n: fcount("onboarding_done") },
    { step: "Chatted with AI", n: fcount("chat_sent") },
    { step: "Generated a widget", n: fcount("widget_generated") },
    { step: "Added a widget", n: fcount("widget_added") },
    { step: "Started checkout", n: fcount("checkout_start") },
    { step: "Paid", n: payCur.payers.length },
  ];

  const heatmap = Array.from({ length: 7 }, (_, dow) =>
    Array.from({ length: 24 }, (_, h) => (heat.find((r) => r._id.dow === dow + 1 && r._id.h === h)?.n as number | undefined) ?? 0),
  );
  const activeSeries = fill(activeByDay, days, ["n"]);

  const currency = (await getPricing()).currency;
  return NextResponse.json({
    days,
    currency,
    kpi: {
      totalDevices,
      proDevices,
      playClicks,
      apkClicks,
      dau,
      wau,
      mau,
      stickiness: mau ? Math.round((dau / mau) * 1000) / 10 : 0,
      newDevices: { cur: newCur, prev: newPrev },
      activeDevices: { cur: actCur, prev: actPrev },
      aiCalls: { cur: useCur.calls, prev: usePrev.calls },
      tokens: { cur: useCur.tokens, prev: usePrev.tokens },
      revenue: { cur: payCur.amount, prev: payPrev.amount },
      payers: { cur: payCur.payers.length, prev: payPrev.payers.length },
      byokShare: useCur.calls ? Math.round((useCur.byok / useCur.calls) * 1000) / 10 : 0,
      conversion: totalDevices ? Math.round(((payers[0]?.n ?? 0) / totalDevices) * 1000) / 10 : 0,
      mrr: Math.round(proDevices * (await getPricing()).plans.pro.price * 100) / 100,
      arpu: Math.round((payCur.amount / Math.max(actCur, 1)) * 100) / 100,
      creditsOutstanding: credits[0] ?? { topup: 0, monthly: 0 },
      lowCredit,
    },
    series: {
      growth: fill(newByDay, days, ["n"]).map((r, i) => ({ ...r, active: Number(activeSeries[i].n) })),
      ai: fill(usageByDay, days, ["calls", "tokensIn", "tokensOut", "byok", "chat", "widget"]),
      revenue: fill(revenueByDay, days, ["amount", "n"]),
    },
    retention: { overall: retOf(cohort), cohorts },
    funnel,
    heatmap,
    breakdown: { byKind, byProvider, platforms, versions, subStatus, eventTypes, revByKind },
    topUsers,
    recentPayments,
    recentEvents,
    system: {
      nvidia: !!process.env.NVIDIA_API_KEY,
      razorpay: !!process.env.RAZORPAY_KEY_ID,
      fakeBilling: process.env.DEV_FAKE_BILLING === "1",
      db: process.env.MONGODB_DB ?? "openwidget",
      model: process.env.NVIDIA_MODEL ?? "qwen/qwen4-35b-a3b",
      node: process.version,
    },
  });
});
