import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AD_UNITS, TEST_DEVICE_IDS } from "./config";
import { adsSdk } from "./sdk";

/** off: no ads. placeholder: no ads SDK in this development client (Expo Go), show the layout only. ready: ads may be requested. */
type AdsStatus = "off" | "placeholder" | "ready";

interface AdsCtx {
  status: AdsStatus;
  /** Opens Google's privacy form again. Null when the user's region doesn't require that choice. */
  openPrivacyOptions: (() => Promise<void>) | null;
}

const Ctx = createContext<AdsCtx>({ status: "off", openPrivacyOptions: null });
export const useAds = () => useContext(Ctx);
/** Room a tab list keeps at its end: the floating tab bar covers it, unless ads are on and the screen ends above the bar. */
export const useListEndSpace = () => (useAds().status === "off" ? 130 : 16);

let initialized: Promise<unknown> | null = null;
/** Starts the SDK once per app run, with test devices registered before the first request. */
function initSdk(sdk: NonNullable<ReturnType<typeof adsSdk>>) {
  initialized ??= (async () => {
    const ads = sdk.default();
    await ads.setRequestConfiguration({ testDeviceIdentifiers: TEST_DEVICE_IDS });
    await ads.initialize();
  })().catch((e) => {
    initialized = null;
    throw e;
  });
  return initialized;
}

/**
 * Asks for consent (Google UMP, shown only where the law requires it), then starts the ads SDK.
 * Nothing is requested from Google until `enabled` is true, so Pro users never reach any of this.
 */
export function AdsProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const [canRequest, setCanRequest] = useState(false);
  const [privacyRequired, setPrivacyRequired] = useState(false);
  const active = enabled && AD_UNITS !== null;

  /** Reads the current consent and allows or stops ads to match it. */
  const applyConsent = useCallback(async () => {
    const sdk = adsSdk();
    if (!sdk) return;
    const info = await sdk.AdsConsent.getConsentInfo();
    setPrivacyRequired(info.privacyOptionsRequirementStatus === sdk.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED);
    if (info.canRequestAds) await initSdk(sdk);
    setCanRequest(info.canRequestAds);
  }, []);

  useEffect(() => {
    const sdk = active ? adsSdk() : null;
    if (!sdk) return;
    void (async () => {
      try {
        await sdk.AdsConsent.gatherConsent({ testDeviceIdentifiers: TEST_DEVICE_IDS });
      } catch (e) {
        // Offline or no consent message set up: an earlier choice may still allow ads, so check below.
        if (__DEV__) console.log("[ads] consent:", e);
      }
      await applyConsent();
    })().catch((e) => {
      if (__DEV__) console.log("[ads] start:", e);
    });
  }, [active, applyConsent]);

  const value = useMemo<AdsCtx>(() => {
    const sdk = active ? adsSdk() : null;
    if (!sdk) return { status: active && __DEV__ ? "placeholder" : "off", openPrivacyOptions: null };
    return {
      status: canRequest ? "ready" : "off",
      openPrivacyOptions: privacyRequired
        ? async () => {
            await sdk.AdsConsent.showPrivacyOptionsForm();
            await applyConsent();
          }
        : null,
    };
  }, [active, canRequest, privacyRequired, applyConsent]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
