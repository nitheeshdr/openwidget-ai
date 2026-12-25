import { Platform } from "react-native";
import ads from "../../ads.config.json";
import { FOSS } from "../config";

/** Every AdMob ID lives in ads.config.json. This picks the right set for the build. */
export interface AdUnits {
  banner: string;
  native: string;
}

const GOOGLE_TEST_PUBLISHER = "ca-app-pub-3940256099942544";
const isRealId = (id: string, sep: "~" | "/") => new RegExp(`^ca-app-pub-\\d{16}${sep}\\d+$`).test(id) && !id.startsWith(GOOGLE_TEST_PUBLISHER);

/**
 * Development builds always use Google's test units, even once real IDs exist, so nobody can create invalid traffic
 * while working on the app. Release builds use the real units, or show no ads at all when any ID is missing.
 */
export const AD_UNITS: AdUnits | null = (() => {
  if (FOSS || Platform.OS !== "android") return null;
  if (__DEV__) return ads.test.android;
  const p = ads.production.android;
  return isRealId(p.appId, "~") && isRealId(p.banner, "/") && isRealId(p.native, "/") ? p : null;
})();

/** Hashed IDs of your own phones (the ads SDK prints them in logcat). They get test ads even in a release build. */
export const TEST_DEVICE_IDS: string[] = ads.testDeviceIds;
