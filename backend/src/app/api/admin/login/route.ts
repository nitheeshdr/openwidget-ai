import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_COOKIE, ADMIN_SESSION_SECONDS, adminCookieOptions, adminLogin } from "@/lib/auth";
import { clientIp, handle, parseBody, rateLimit } from "@/lib/http";

const schema = z.object({ email: z.string().max(200), password: z.string().max(200), code: z.string().max(12).optional() });

/** Signs in and sets an httpOnly session cookie, so a page refresh keeps you signed in and no script can read the token. */
export const POST = handle(async (req) => {
  // 8 tries per 15 minutes per address, and 60 across everyone, so guessing is slow even from many addresses.
  await rateLimit(`admin-login:${clientIp(req)}`, 8, 15 * 60_000);
  await rateLimit("admin-login:all", 60, 15 * 60_000);
  const { email, password, code } = await parseBody(req, schema);
  const token = adminLogin(email, password, code);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, { ...adminCookieOptions, maxAge: ADMIN_SESSION_SECONDS });
  return res;
});
