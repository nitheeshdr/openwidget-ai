import { RNHostView, useMaterialColors } from "@expo/ui/jetpack-compose";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import React, { useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { useAds } from "./AdsProvider";
import { AD_UNITS } from "./config";
import { adsSdk } from "./sdk";

const MAX_HEIGHT = 100;
/** Clear space above the ad, so a tap meant for the content never lands on it. */
const GAP = 24;
/** Google's shortest allowed refresh. A slot that comes back sooner stays empty instead of requesting again. */
const MIN_REQUEST_MS = 60_000;
let lastRequest = 0;

/**
 * An inline banner for the end of a scrolling Compose list. Render it only on a screen the user can see.
 * It takes no space when there is no ad. Refreshing is left to AdMob.
 */
export function BannerSlot({ side = 16 }: { side?: number }) {
  const { status } = useAds();
  const colors = useMaterialColors();
  const { width: screen } = useWindowDimensions();
  const width = Math.floor(screen - side * 2);
  if (status === "off") return null;
  return (
    <RNHostView matchContents={{ vertical: true }} modifiers={[fillMaxWidth()]}>
      {status === "ready" ? <Banner width={width} /> : (
        <View style={{ paddingTop: GAP }}>
          <View style={{ width, height: MAX_HEIGHT, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: String(colors.outline), alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: String(colors.onSurfaceVariant), fontSize: 13 }}>Ad placeholder · banner</Text>
          </View>
        </View>
      )}
    </RNHostView>
  );
}

function Banner({ width }: { width: number }) {
  const sdk = adsSdk();
  const [state, setState] = useState<"loading" | "loaded" | "failed">(() => {
    if (Date.now() - lastRequest < MIN_REQUEST_MS) return "failed";
    lastRequest = Date.now();
    return "loading";
  });
  if (!sdk || !AD_UNITS || state === "failed") return <View />;
  return (
    <View style={{ paddingTop: state === "loaded" ? GAP : 0, alignItems: "center" }}>
      <sdk.BannerAd
        unitId={AD_UNITS.banner}
        size={sdk.BannerAdSize.INLINE_ADAPTIVE_BANNER}
        width={width}
        maxHeight={MAX_HEIGHT}
        onAdLoaded={() => setState("loaded")}
        onAdFailedToLoad={(e) => {
          if (__DEV__) console.log("[ads] banner:", e.message);
          // a failed refresh keeps the ad that is already showing
          setState((s) => (s === "loaded" ? s : "failed"));
        }}
      />
    </View>
  );
}
