import { NextResponse } from "next/server";
import { countClick } from "@/lib/clicks";
import { playUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

/** /play counts the click and sends the visitor to Google Play. */
export function GET(req: Request) {
  countClick(req, "play");
  return NextResponse.redirect(playUrl, 302);
}
