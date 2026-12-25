import { after } from "next/server";
import { collections, type ClickDoc } from "./db";

/** Counts a get-the-app click after the response is sent. Crawlers are skipped, and a database error never blocks the visitor. */
export function countClick(req: Request, target: ClickDoc["target"]) {
  if (/bot|crawl|spider|preview|facebookexternalhit/i.test(req.headers.get("user-agent") ?? "")) return;
  after(async () => {
    try {
      await (await collections()).clicks.insertOne({ target, ts: new Date() });
    } catch (e) {
      console.error("click not counted", e);
    }
  });
}
