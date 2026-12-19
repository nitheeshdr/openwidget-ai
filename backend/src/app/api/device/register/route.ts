import { NextResponse } from "next/server";
import { z } from "zod";
import { registerDevice } from "@/lib/auth";
import { handle, parseBody, rateLimit } from "@/lib/http";

const schema = z.object({
  platform: z.string().max(20).optional(),
  appVersion: z.string().max(20).optional(),
});

export const POST = handle(async (req) => {
  rateLimit(`register:${req.headers.get("x-forwarded-for") ?? "local"}`, 10, 60 * 60_000);
  const info = await parseBody(req, schema);
  return NextResponse.json(await registerDevice(info));
});
