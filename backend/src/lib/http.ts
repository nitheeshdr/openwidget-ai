import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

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

const hits = new Map<string, { count: number; reset: number }>();

/** Small in-memory limiter. Use Redis/Upstash if you run more than one instance. */
export function rateLimit(key: string, max: number, windowMs = 60_000) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  if (++h.count > max) throw new HttpError(429, "Too many requests, slow down", "rate_limited");
}
