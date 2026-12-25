import { Collection, MongoClient } from "mongodb";
import type { PlanId } from "./plans";

export interface DeviceDoc {
  _id: string;
  tokenHash: string;
  createdAt: Date;
  lastSeenAt: Date;
  platform?: string;
  country?: string; // billing country, picked on the billing page
  appVersion?: string;
  plan: PlanId;
  subscription?: {
    status: string;
    razorpaySubscriptionId?: string;
    cancelAtPeriodEnd?: boolean;
    currentPeriodEnd?: Date;
  };
  monthlyCredits: number;
  topupCredits: number;
  creditsResetAt: Date;
}

export interface EventDoc {
  deviceId: string;
  type: string;
  props?: Record<string, string | number | boolean>;
  ts: Date;
}

/** A click on a get-the-app button on the website. No visitor data, only the store and the time. */
export interface ClickDoc {
  target: "play" | "apk";
  ts: Date;
}

export interface UsageDoc {
  deviceId: string;
  kind: "chat" | "widget";
  byok: boolean;
  provider?: string;
  credits: number;
  tokensIn: number;
  tokensOut: number;
  ts: Date;
}

export interface PaymentDoc {
  _id: string; // Razorpay payment id => idempotent
  deviceId: string;
  kind: "subscription" | "topup" | "fake";
  amount: number; // major units (rupees)
  currency: string;
  amountUsd?: number; // legacy rows from the Stripe era
  credits?: number;
  ts: Date;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongoClient: Promise<MongoClient> | undefined;
  // eslint-disable-next-line no-var
  var _indexesReady: Promise<void> | undefined;
}

function client(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  globalThis._mongoClient ??= new MongoClient(uri).connect();
  return globalThis._mongoClient;
}

export interface SettingsDoc {
  _id: string;
  plans?: Partial<Record<"free" | "pro", { monthlyCredits?: number; price?: number; maxWidgets?: number }>>;
  topups?: Partial<Record<"s" | "m" | "l", { credits?: number; price?: number }>>;
  costs?: { chat?: number; widget?: number };
  features?: Partial<Record<"subscription" | "topup" | "byok", boolean>>;
  razorpayPlans?: Record<string, string>; // "<minor amount>-<currency>" => Razorpay plan id
}

export interface LimitDoc {
  _id: string; // "<key>:<window>"
  count: number;
  expireAt: Date;
}

export interface Collections {
  limits: Collection<LimitDoc>;
  settings: Collection<SettingsDoc>;
  devices: Collection<DeviceDoc>;
  events: Collection<EventDoc>;
  usage: Collection<UsageDoc>;
  payments: Collection<PaymentDoc>;
  clicks: Collection<ClickDoc>;
}

export async function collections(): Promise<Collections> {
  const db = (await client()).db(process.env.MONGODB_DB ?? "openwidget");
  const c: Collections = {
    limits: db.collection<LimitDoc>("limits"),
    settings: db.collection<SettingsDoc>("settings"),
    devices: db.collection<DeviceDoc>("devices"),
    events: db.collection<EventDoc>("events"),
    usage: db.collection<UsageDoc>("usage"),
    payments: db.collection<PaymentDoc>("payments"),
    clicks: db.collection<ClickDoc>("clicks"),
  };
  globalThis._indexesReady ??= Promise.all([
    c.devices.createIndex({ lastSeenAt: -1 }),
    c.devices.createIndex({ createdAt: -1 }),
    c.devices.createIndex({ "subscription.razorpaySubscriptionId": 1 }, { sparse: true }),
    c.events.createIndex({ ts: -1 }),
    c.events.createIndex({ deviceId: 1, ts: -1 }),
    c.events.createIndex({ ts: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 }),
    c.usage.createIndex({ ts: -1 }),
    c.usage.createIndex({ deviceId: 1, ts: -1 }),
    c.payments.createIndex({ ts: -1 }),
    c.clicks.createIndex({ target: 1, ts: -1 }),
    c.limits.createIndex({ expireAt: 1 }, { expireAfterSeconds: 0 }),
  ]).then(() => undefined);
  await globalThis._indexesReady;
  return c;
}
