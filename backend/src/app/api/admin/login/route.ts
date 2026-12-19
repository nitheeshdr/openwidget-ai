import { NextResponse } from "next/server";
import { z } from "zod";
import { adminLogin } from "@/lib/auth";
import { handle, parseBody, rateLimit } from "@/lib/http";

const schema = z.object({ email: z.string().max(200), password: z.string().max(200) });

export const POST = handle(async (req) => {
  rateLimit(`admin-login:${req.headers.get("x-forwarded-for") ?? "local"}`, 8);
  const { email, password } = await parseBody(req, schema);
  return NextResponse.json({ token: adminLogin(email, password) });
});
