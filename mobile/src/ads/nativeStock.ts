import type { NativeAd } from "react-native-google-mobile-ads";
import { AD_UNITS } from "./config";
import { adsSdk } from "./sdk";

/** Google counts no revenue for a native ad first shown more than an hour after loading. */
export const MAX_AGE_MS = 55 * 60_000;
/** Shortest wait after a failed load before asking Google again. */
const RETRY_MS = 60_000;

/**
 * One native ad, loaded ahead of time and shared by every slot, so a screen opens with its ad already there.
 * Only one is kept: ads that are requested but never shown lower the show rate.
 */
let open = false;
let ready: { ad: NativeAd; at: number } | null = null;
let loading: Promise<NativeAd | null> | null = null;
let failedAt = 0;

function load(): Promise<NativeAd | null> {
  const sdk = adsSdk();
  if (!open || !sdk || !AD_UNITS || Date.now() - failedAt < RETRY_MS) return Promise.resolve(null);
  return sdk.NativeAd.createForAdRequest(AD_UNITS.native, {
    aspectRatio: sdk.NativeMediaAspectRatio.LANDSCAPE,
    adChoicesPlacement: sdk.NativeAdChoicesPlacement.TOP_RIGHT,
    startVideoMuted: true,
  }).then(
    (ad) => {
      failedAt = 0;
      if (open) return ad;
      ad.destroy(); // consent or the plan changed while it was loading
      return null;
    },
    (e) => {
      if (__DEV__) console.log("[ads] native:", e);
      failedAt = Date.now();
      return null;
    },
  );
}

/** Loads the next ad in the background, unless one is waiting already. Only call it while ads are allowed (status "ready"). */
export function refill() {
  open = true;
  if (ready || loading) return;
  loading = load();
  void loading.then((ad) => {
    loading = null;
    if (ad) ready = { ad, at: Date.now() };
  });
}

/** Stops requests and drops the waiting ad (Pro plan, or consent withdrawn). */
export function closeStock() {
  open = false;
  ready?.ad.destroy();
  ready = null;
}

/** The waiting ad, if there is one, without waiting. The caller owns it and must destroy it. The next one starts loading. */
export function takeReady(): NativeAd | null {
  if (ready && Date.now() - ready.at > MAX_AGE_MS) {
    ready.ad.destroy();
    ready = null;
  }
  const ad = ready?.ad ?? null;
  ready = null;
  refill();
  return ad;
}

/** The waiting ad, or a newly loaded one. Null when there is none to show. */
export async function takeAd(): Promise<NativeAd | null> {
  for (;;) {
    const ad = takeReady();
    if (ad || !loading) return ad;
    const pending = loading;
    // Several slots may wait here: the first gets this ad, and the others go round again for the next one.
    if (!(await pending)) return null;
  }
}
