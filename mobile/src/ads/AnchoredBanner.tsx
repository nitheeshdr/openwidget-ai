import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View, useColorScheme, useWindowDimensions } from "react-native";
import type { BannerAd } from "react-native-google-mobile-ads";
import { useApp } from "../state";
import { NAV } from "../theme";
import { useAds } from "./AdsProvider";
import { AD_UNITS } from "./config";
import { adsSdk } from "./sdk";

/** Clear, non-tappable space between the screen's content and the ad, so a tap meant for the content misses it. */
const GAP = 12;
/** Height kept while the first ad loads, so content doesn't move under the user's finger when it arrives. */
const RESERVED = 100;
/** Waits before asking again after a failed load. The last one repeats, so a phone that was offline gets its ad later. */
const RETRY_MS = [30_000, 60_000, 120_000, 300_000];

/**
 * Google's anchored adaptive banner, docked below the screen's content and above the tab bar: nothing scrolls under it
 * or covers it. It stays mounted while hidden, so switching tabs never requests another ad.
 */
export function AnchoredBanner({ visible, onHeight }: { visible: boolean; onHeight: (height: number) => void }) {
  const { status } = useAds();
  const [seen, setSeen] = useState(visible);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (visible) setSeen(true);
  }, [visible]);
  const shown = visible && status !== "off";
  useEffect(() => onHeight(shown ? height : 0), [shown, height, onHeight]);

  const system = useColorScheme();
  const { themeMode } = useApp();
  const c = NAV[(themeMode === "system" ? system === "dark" : themeMode === "dark") ? "dark" : "light"];

  if (status === "off" || !seen) return null;
  return (
    <View style={{ display: visible ? "flex" : "none" }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {status === "ready" ? (
        <Banner />
      ) : (
        <View style={[styles.slot, styles.placeholder, { borderColor: c.edge }]}>
          <Text style={{ color: c.text, fontSize: 13 }}>Ad placeholder · banner</Text>
        </View>
      )}
    </View>
  );
}

function Banner() {
  const sdk = adsSdk();
  const { width } = useWindowDimensions();
  const ref = useRef<BannerAd>(null);
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");
  const failures = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!sdk || !AD_UNITS) return null;
  return (
    // A failed slot takes no space, but the ad view stays so that it can load again.
    <View style={state === "failed" ? styles.collapsed : styles.slot}>
      <sdk.BannerAd
        ref={ref}
        unitId={AD_UNITS.banner}
        size={sdk.BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER}
        width={Math.floor(width)}
        onAdLoaded={() => {
          clearTimeout(timer.current);
          failures.current = 0;
          setState("loaded");
        }}
        onAdFailedToLoad={(e) => {
          if (__DEV__) console.log("[ads] banner:", e.message);
          // a failed refresh keeps the ad that is already showing
          setState((s) => (s === "loaded" ? s : "failed"));
          const wait = RETRY_MS[Math.min(failures.current++, RETRY_MS.length - 1)];
          clearTimeout(timer.current);
          timer.current = setTimeout(() => ref.current?.load(), wait);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { marginTop: GAP, minHeight: RESERVED, alignItems: "center", justifyContent: "center" },
  placeholder: { marginHorizontal: 16, borderRadius: 12, borderWidth: 1, borderStyle: "dashed" },
  collapsed: { height: 0, overflow: "hidden" },
});
