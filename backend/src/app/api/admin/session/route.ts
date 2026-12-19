import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { handle } from "@/lib/http";

/** Cheap check used by the admin UI on page load to validate a stored session. */
export const GET = handle(async (req) => {
  requireAdmin(req);
  return NextResponse.json({ ok: true });
});
