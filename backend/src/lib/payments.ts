import { collections, type PaymentDoc } from "./db";

/** Inserts a payment once. The Razorpay payment id is the key, so the app's verify call and the webhook can both run safely. */
export async function recordPayment(doc: PaymentDoc) {
  const { payments } = await collections();
  try {
    await payments.insertOne(doc);
    return true;
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return false; // already processed
    throw e;
  }
}
