import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { collections } from "./db";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export function handle<C = unknown>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) {
        return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
      }
      if (e instanceof ZodError) {
        return NextResponse.json(
          { error: "Invalid request", code: "bad_request", issues: e.issues.map((i) => i.message) },
          { status: 400 },
        );
      }
      console.error(e);
      return NextResponse.json({ error: "Server error", code: "server" }, { status: 500 });
    }
  };
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Body must be JSON", "bad_request");
  }
  return schema.parse(raw);
}

/** The caller's address as the platform saw it (Vercel puts the real client first in x-forwarded-for). */
export function clientIp(req: Request) {
  return (req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim() || "local";
}

/**
 * Fixed-window limiter kept in MongoDB, so it holds across every serverless instance (a per-process map
 * would reset on each cold start). If the database is unreachable it lets the request through.
 */
export async function rateLimit(key: string, max: number, windowMs = 60_000) {
  const now = Date.now();
  const bucket = Math.floor(now / windowMs);
  let count = 0;
  try {
    const { limits } = await collections();
    const r = await limits.findOneAndUpdate(
      { _id: `${key}:${bucket}` },
      { $inc: { count: 1 }, $setOnInsert: { expireAt: new Date((bucket + 1) * windowMs + 60_000) } },
      { upsert: true, returnDocument: "after" },
    );
    count = r?.count ?? 0;
  } catch (e) {
    console.error("rate limit store unavailable", e);
    return;
  }
  if (count > max) throw new HttpError(429, "Too many requests, slow down", "rate_limited");
}
