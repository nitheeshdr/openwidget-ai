import crypto from "node:crypto";
import { collections, type DeviceDoc } from "./db";
import { CREDIT_PERIOD_MS } from "./plans";
import { getPricing } from "./pricing";
import { HttpError } from "./http";
import { refreshCredits } from "./credits";
import { verifyTotp } from "./totp";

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
export function adminLogin(email: string, password: string, otp = ""): string {
  const e = process.env.ADMIN_EMAIL;
  const p = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_TOKEN;
  if (!e || !p || !secret || !eq(email.trim().toLowerCase(), e.toLowerCase()) || !eq(password, p)) {
    throw new HttpError(401, "Wrong email or password", "unauthorized");
  }
  // Optional second factor: set ADMIN_TOTP_SECRET (base32) to require an authenticator code.
  const totp = process.env.ADMIN_TOTP_SECRET;
  if (totp) {
    if (!otp.trim()) throw new HttpError(401, "Enter the 6-digit code from your authenticator app", "totp_required");
    if (!verifyTotp(totp, otp)) throw new HttpError(401, "That code is wrong or expired", "totp_wrong");
  }
  const exp = String(Date.now() + ADMIN_SESSION_SECONDS * 1000);
  return `${exp}.${sign(exp)}`;
}

const prod = process.env.NODE_ENV === "production";
/** In production the "__Host-" prefix makes browsers refuse the cookie unless it is Secure, path "/" and has no Domain. */
export const ADMIN_COOKIE = prod ? "__Host-admin_session" : "admin_session";
export const ADMIN_SESSION_SECONDS = 8 * 3600;
export const adminCookieOptions = { httpOnly: true, sameSite: "strict", secure: prod, path: "/" } as const;

function cookieValue(req: Request, name: string) {
  const m = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(req.headers.get("cookie") ?? "");
  return m ? decodeURIComponent(m[1]) : "";
}

/**
 * Accepts the httpOnly session cookie (the admin UI) or the x-admin-token header (scripts).
 * Cookie sessions are signed and expire; the raw token is only honoured in the header. Writes made
 * with a cookie must come from this site (Origin check), on top of SameSite=Strict.
 */
export function requireAdmin(req: Request) {
  const secret = process.env.ADMIN_TOKEN;
  if (!secret) throw new HttpError(401, "Sign in required", "unauthorized");
  const header = req.headers.get("x-admin-token");
  if (header && eq(header, secret)) return;
  const cookie = cookieValue(req, ADMIN_COOKIE);
  const [exp, sig] = cookie.split(".");
  if (exp && sig && Number(exp) > Date.now() && eq(sig, sign(exp))) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.headers.get("origin");
      if (!origin || new URL(origin).host !== req.headers.get("host")) throw new HttpError(403, "Cross-site request blocked", "forbidden");
    }
    return;
  }
  throw new HttpError(401, "Sign in required", "unauthorized");
}
