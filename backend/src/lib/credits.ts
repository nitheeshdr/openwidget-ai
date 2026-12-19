import { collections, type DeviceDoc } from "./db";
import { CREDIT_PERIOD_MS } from "./plans";
import { getPricing } from "./pricing";
import { HttpError } from "./http";

/** Lazily refills the monthly allowance when the period has ended. */
export async function refreshCredits(d: DeviceDoc): Promise<DeviceDoc> {
  if (d.creditsResetAt > new Date()) return d;
  const { devices } = await collections();
  const { plans } = await getPricing();
  const updated = await devices.findOneAndUpdate(
    { _id: d._id, creditsResetAt: d.creditsResetAt },
    {
      $set: {
        monthlyCredits: plans[d.plan].monthlyCredits,
        creditsResetAt: new Date(Date.now() + CREDIT_PERIOD_MS),
      },
    },
    { returnDocument: "after" },
  );
  return updated ?? (await devices.findOne({ _id: d._id })) ?? d;
}

/** Spends monthly credits first, then top-up credits. Throws 402 if short. */
export async function spendCredits(d: DeviceDoc, cost: number) {
  const { devices } = await collections();
  const r1 = await devices.updateOne(
    { _id: d._id, monthlyCredits: { $gte: cost } },
    { $inc: { monthlyCredits: -cost } },
  );
  if (r1.modifiedCount) return;

  const fresh = await devices.findOne({ _id: d._id });
  if (!fresh || fresh.monthlyCredits + fresh.topupCredits < cost) {
    throw new HttpError(402, "You're out of credits. Top up, go Pro, or add your own API key.", "no_credits");
  }
  const fromTopup = cost - fresh.monthlyCredits;
  const r2 = await devices.updateOne(
    { _id: d._id, monthlyCredits: fresh.monthlyCredits, topupCredits: { $gte: fromTopup } },
    { $set: { monthlyCredits: 0 }, $inc: { topupCredits: -fromTopup } },
  );
  if (!r2.modifiedCount) throw new HttpError(409, "Please try again", "conflict");
}

export async function refundCredits(deviceId: string, cost: number) {
  const { devices } = await collections();
  await devices.updateOne({ _id: deviceId }, { $inc: { monthlyCredits: cost } });
}

export async function addTopup(deviceId: string, credits: number) {
  const { devices } = await collections();
  await devices.updateOne({ _id: deviceId }, { $inc: { topupCredits: credits } });
}

export async function setPro(
  deviceId: string,
  sub: NonNullable<DeviceDoc["subscription"]>,
  refill: boolean,
) {
  const { devices } = await collections();
  const { plans } = await getPricing();
  await devices.updateOne(
    { _id: deviceId },
    {
      $set: {
        plan: "pro",
        subscription: sub,
        ...(refill
          ? { monthlyCredits: plans.pro.monthlyCredits, creditsResetAt: new Date(Date.now() + CREDIT_PERIOD_MS) }
          : {}),
      },
    },
  );
}

export async function setFree(deviceId: string, status: string) {
  const { devices } = await collections();
  await devices.updateOne(
    { _id: deviceId },
    { $set: { plan: "free", "subscription.status": status }, $unset: { "subscription.currentPeriodEnd": "", "subscription.cancelAtPeriodEnd": "" } },
  );
}

export function publicCredits(d: DeviceDoc) {
  return {
    monthly: d.monthlyCredits,
    topup: d.topupCredits,
    total: d.monthlyCredits + d.topupCredits,
    resetsAt: d.creditsResetAt.toISOString(),
  };
}
