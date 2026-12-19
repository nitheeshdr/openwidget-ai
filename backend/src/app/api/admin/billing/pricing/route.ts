import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { handle, parseBody } from "@/lib/http";
import { getPricing, savePricing } from "@/lib/pricing";

const n = z.number().min(0).max(10_000_000);
const schema = z.object({
  plans: z.object({
    free: z.object({ monthlyCredits: n, maxWidgets: n }).partial(),
    pro: z.object({ monthlyCredits: n, maxWidgets: n, price: n }).partial(),
  }).partial().optional(),
  topups: z.object({
    s: z.object({ credits: n, price: n }).partial(),
    m: z.object({ credits: n, price: n }).partial(),
    l: z.object({ credits: n, price: n }).partial(),
  }).partial().optional(),
  costs: z.object({ chat: n, widget: n }).partial().optional(),
  features: z.object({ subscription: z.boolean(), topup: z.boolean(), byok: z.boolean() }).partial().optional(),
});

/** Edit plan prices, credit allowances and per-action costs. Takes effect for new purchases right away. */
export const POST = handle(async (req) => {
  requireAdmin(req);
  await savePricing(await parseBody(req, schema));
  return NextResponse.json({ pricing: await getPricing() });
});
