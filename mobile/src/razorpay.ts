import { api } from "./api";

type Result = { razorpay_payment_id: string; razorpay_order_id?: string; razorpay_subscription_id?: string; razorpay_signature: string };
type Sdk = { open: (options: Record<string, unknown>) => Promise<Result> };

/** The SDK is a native module: it's missing in Expo Go and in builds made before it was added. */
function sdk(): Sdk | null {
  try {
    const m = require("react-native-razorpay");
    const s = (m?.default ?? m) as Sdk | undefined;
    return s && typeof s.open === "function" ? s : null;
  } catch {
    return null;
  }
}

export const hasRazorpaySdk = () => !!sdk();

export interface NativeCheckout {
  keyId: string;
  orderId?: string;
  subscriptionId?: string;
  amount?: number;
  currency?: string;
  name: string;
  description: string;
}

export type PayOutcome = "paid" | "cancelled";

/** Opens Razorpay's in-app checkout, then asks the server to verify the signature and apply the purchase. */
export async function payWithSdk(c: NativeCheckout, accent: string): Promise<PayOutcome> {
  const s = sdk();
  if (!s) throw new Error("Razorpay isn't available in this build");
  let r: Result;
  try {
    r = await s.open({
      key: c.keyId,
      name: c.name,
      description: c.description,
      theme: { color: accent },
      ...(c.orderId ? { order_id: c.orderId, amount: c.amount, currency: c.currency } : { subscription_id: c.subscriptionId }),
    });
  } catch (e) {
    const err = e as { code?: number; description?: string };
    // 0 = the user closed the sheet, 2 = network. Anything else carries Razorpay's own message.
    if (err?.code === 0 || err?.code === 2) return "cancelled";
    throw new Error(err?.description ?? "Payment failed");
  }
  await api("/api/billing/verify", {
    body: {
      paymentId: r.razorpay_payment_id,
      orderId: r.razorpay_order_id,
      subscriptionId: r.razorpay_subscription_id,
      signature: r.razorpay_signature,
    },
  });
  return "paid";
}
