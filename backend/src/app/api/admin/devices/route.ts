import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { collections } from "@/lib/db";
import { handle } from "@/lib/http";

export const GET = handle(async (req) => {
  requireAdmin(req);
  const url = new URL(req.url);
  const plan = url.searchParams.get("plan");
  const q = url.searchParams.get("q")?.trim();
  const sort = url.searchParams.get("sort") ?? "lastSeenAt";
  const sortKey: Record<string, 1 | -1> = { [["lastSeenAt", "createdAt", "topupCredits", "monthlyCredits"].includes(sort) ? sort : "lastSeenAt"]: -1 };
  const { devices } = await collections();
  const filter: Record<string, unknown> = {};
  if (plan === "free" || plan === "pro") filter.plan = plan;
  if (q) filter._id = { $regex: `^${q.replace(/[^\w-]/g, "")}` };
  const list = await devices
    .find(filter, { projection: { tokenHash: 0 } })
    .sort(sortKey)
    .limit(Math.min(Number(url.searchParams.get("limit")) || 100, 500))
    .toArray();
  return NextResponse.json({ devices: list, total: await devices.countDocuments(filter) });
});
