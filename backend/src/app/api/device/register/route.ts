import { NextResponse } from "next/server";
import { z } from "zod";
import { registerDevice } from "@/lib/auth";
import { clientIp, handle, parseBody, rateLimit } from "@/lib/http";

const schema = z.object({
  platform: z.string().max(20).optional(),
  appVersion: z.string().max(20).optional(),
});

export const POST = handle(async (req) => {
  await rateLimit(`register:${clientIp(req)}`, 10, 60 * 60_000);
  const info = await parseBody(req, schema);
  return NextResponse.json(await registerDevice(info));
});
