import { isRunningInExpoGo } from "expo";
import { TurboModuleRegistry } from "react-native";

type Sdk = typeof import("react-native-google-mobile-ads");

let cached: Sdk | null | undefined;

/**
 * The ads SDK is native code: it is missing in Expo Go and in builds made before it was added.
 * Importing the package there throws, so check for the native module first and only then load it.
 */
export function adsSdk(): Sdk | null {
  if (cached === undefined) {
    const present = !isRunningInExpoGo() && !!TurboModuleRegistry.get("RNGoogleMobileAdsModule");
    cached = present ? (require("react-native-google-mobile-ads") as Sdk) : null;
  }
  return cached;
}
