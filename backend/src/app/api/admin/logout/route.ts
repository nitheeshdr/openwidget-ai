import { NextResponse } from "next/server";
import { ADMIN_COOKIE } from "@/lib/auth";
import { handle } from "@/lib/http";

export const POST = handle(async () => {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  return res;
});
