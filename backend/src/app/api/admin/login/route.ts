import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_COOKIE, ADMIN_SESSION_SECONDS, adminLogin } from "@/lib/auth";
import { handle, parseBody, rateLimit } from "@/lib/http";

const schema = z.object({ email: z.string().max(200), password: z.string().max(200) });

/** Signs in and sets an httpOnly session cookie, so a page refresh keeps you signed in and no script can read the token. */
export const POST = handle(async (req) => {
  rateLimit(`admin-login:${req.headers.get("x-forwarded-for") ?? "local"}`, 8);
  const { email, password } = await parseBody(req, schema);
  const token = adminLogin(email, password);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_SECONDS,
  });
  return res;
});
