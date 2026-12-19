import crypto from "node:crypto";
import { collections, type DeviceDoc } from "./db";
import { CREDIT_PERIOD_MS } from "./plans";
import { getPricing } from "./pricing";
import { HttpError } from "./http";
import { refreshCredits } from "./credits";

const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

/** Login-free: each install gets an anonymous device id + secret. */
export async function registerDevice(info: { platform?: string; appVersion?: string }) {
  const { devices } = await collections();
  const id = crypto.randomUUID();
  const secret = crypto.randomBytes(32).toString("base64url");
  const now = new Date();
  const { plans } = await getPricing();
  const doc: DeviceDoc = {
    _id: id,
    tokenHash: sha256(secret),
    createdAt: now,
    lastSeenAt: now,
    platform: info.platform,
    appVersion: info.appVersion,
    plan: "free",
    monthlyCredits: plans.free.monthlyCredits,
    topupCredits: 0,
    creditsResetAt: new Date(now.getTime() + CREDIT_PERIOD_MS),
  };
  await devices.insertOne(doc);
  return { deviceId: id, token: `${id}.${secret}` };
}

export async function authDevice(req: Request): Promise<DeviceDoc> {
  const m = /^Bearer ([\w-]+)\.([\w-]+)$/.exec(req.headers.get("authorization") ?? "");
  if (!m) throw new HttpError(401, "Missing device token", "unauthorized");
  const { devices } = await collections();
  const d = await devices.findOne({ _id: m[1] });
  const given = Buffer.from(sha256(m[2]), "hex");
  const want = d ? Buffer.from(d.tokenHash, "hex") : given;
  if (!d || given.length !== want.length || !crypto.timingSafeEqual(given, want)) {
    throw new HttpError(401, "Invalid device token", "unauthorized");
  }
  if (Date.now() - d.lastSeenAt.getTime() > 60_000) {
    d.lastSeenAt = new Date();
    await devices.updateOne({ _id: d._id }, { $set: { lastSeenAt: d.lastSeenAt } });
  }
  return refreshCredits(d);
}

const eq = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const sign = (exp: string) => crypto.createHmac("sha256", process.env.ADMIN_TOKEN ?? "").update(`admin.${exp}`).digest("hex");

/** Checks the backend login (ADMIN_EMAIL / ADMIN_PASSWORD from env) and returns a 12h signed session token. */
export function adminLogin(email: string, password: string): string {
  const e = process.env.ADMIN_EMAIL;
  const p = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_TOKEN;
  if (!e || !p || !secret || !eq(email.trim().toLowerCase(), e.toLowerCase()) || !eq(password, p)) {
    throw new HttpError(401, "Wrong email or password", "unauthorized");
  }
  const exp = String(Date.now() + 12 * 3600_000);
  return `${exp}.${sign(exp)}`;
}

export const ADMIN_COOKIE = "admin_session";
export const ADMIN_SESSION_SECONDS = 12 * 3600;

function cookieValue(req: Request, name: string) {
  const m = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(req.headers.get("cookie") ?? "");
  return m ? decodeURIComponent(m[1]) : "";
}

/** Accepts the httpOnly session cookie (the admin UI) or the x-admin-token header (scripts). */
export function requireAdmin(req: Request) {
  const given = req.headers.get("x-admin-token") || cookieValue(req, ADMIN_COOKIE);
  const secret = process.env.ADMIN_TOKEN;
  if (secret && eq(given, secret)) return; // raw token still works for scripts
  const [exp, sig] = given.split(".");
  if (secret && exp && sig && Number(exp) > Date.now() && eq(sig, sign(exp))) return;
  throw new HttpError(401, "Sign in required", "unauthorized");
}
