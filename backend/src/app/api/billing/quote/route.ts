import { NextResponse } from "next/server";
import { authDevice } from "@/lib/auth";
import { COUNTRIES, quoteFor } from "@/lib/countries";
import { handle } from "@/lib/http";
import { getPricing } from "@/lib/pricing";

/** Prices in the currency of the given country (?country=US). Falls back to the country saved on the device. */
export const GET = handle(async (req) => {
  const d = await authDevice(req);
  const code = new URL(req.url).searchParams.get("country") ?? d.country;
  return NextResponse.json({ ...quoteFor(await getPricing(), code), countries: COUNTRIES });
});
