import { NextResponse } from "next/server";
import { z } from "zod";
import { authDevice } from "@/lib/auth";
import { collections } from "@/lib/db";
import { handle, parseBody, rateLimit } from "@/lib/http";

const schema = z.object({
  events: z
    .array(
      z.object({
        type: z.string().regex(/^[a-z0-9_]{2,40}$/),
        props: z.record(z.string().max(40), z.union([z.string().max(100), z.number(), z.boolean()])).optional(),
      }),
    )
    .min(1)
    .max(20),
});

/** First-party, anonymous product analytics (screen views, onboarding steps, etc). */
export const POST = handle(async (req) => {
  const d = await authDevice(req);
  await rateLimit(`events:${d._id}`, 30);
  const { events } = await parseBody(req, schema);
  const col = await collections();
  const ts = new Date();
  await col.events.insertMany(events.map((e) => ({ deviceId: d._id, type: e.type, props: e.props, ts })));
  return NextResponse.json({ ok: true });
});
