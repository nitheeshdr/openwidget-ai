import { RNHostView, useMaterialColors } from "@expo/ui/jetpack-compose";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import React, { useEffect, useRef, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import type { NativeAd } from "react-native-google-mobile-ads";
import { useAds } from "./AdsProvider";
import { MAX_AGE_MS, takeAd, takeReady } from "./nativeStock";
import { adsSdk } from "./sdk";

/** How long an ad stays before opening the screen again may replace it. */
const MIN_SHOW_MS = 60_000;

export type NativeSlotState = { kind: "none" } | { kind: "placeholder" } | { kind: "loading" } | { kind: "ad"; ad: NativeAd };

/**
 * Holds one native ad for a place on a screen, filled from the preloaded stock the first time `visible` is true.
 * Call it in the screen, not in the list item, so filtering and scrolling never request another ad.
 *
 * The ad only ever changes at the moment the screen is opened, never while someone is using it, and only once it has
 * been seen (counted an impression) for a while, or has gone unseen for so long that it no longer pays. A failed load is likewise retried only when the screen is opened again.
 */
export function useNativeSlot(visible: boolean): NativeSlotState {
  const { status } = useAds();
  const [ad, setAd] = useState<NativeAd | null>(null);
  const [failed, setFailed] = useState(false);
  const held = useRef<{ ad: NativeAd; at: number; seenAt: number } | null>(null);
  const waiting = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      held.current?.ad.destroy();
      held.current = null;
    };
  }, []);

  useEffect(() => {
    const sdk = adsSdk();
    if (!visible || status !== "ready" || !sdk) return;

    const show = (next: NativeAd) => {
      held.current?.ad.destroy();
      const entry = { ad: next, at: Date.now(), seenAt: 0 };
      next.addAdEventListener(sdk.NativeAdEventType.IMPRESSION, () => {
        entry.seenAt ||= Date.now();
      });
      held.current = entry;
      setAd(next);
    };

    if (held.current) {
      const { at, seenAt } = held.current;
      if (Date.now() - (seenAt || at) < (seenAt ? MIN_SHOW_MS : MAX_AGE_MS)) return;
      const next = takeReady();
      if (next) show(next);
      return;
    }
    if (waiting.current) return;
    waiting.current = true;
    setFailed(false);
    void takeAd().then((next) => {
      waiting.current = false;
      if (!alive.current) next?.destroy();
      else if (next) show(next);
      else setFailed(true);
    });
  }, [visible, status]);

  if (status === "placeholder") return { kind: "placeholder" };
  if (status !== "ready" || failed) return { kind: "none" };
  return ad ? { kind: "ad", ad } : { kind: "loading" };
}

/** A native ad card for a Compose list. The height is fixed, so nothing moves under the user's finger when the ad arrives. */
export function NativeSlot({ state }: { state: NativeSlotState }) {
  const m = useMaterialColors();
  if (state.kind === "none") return null;
  const c = { text: String(m.onSurface), muted: String(m.onSurfaceVariant), line: String(m.outlineVariant), card: String(m.surfaceContainerLow), button: String(m.primary), onButton: String(m.onPrimary) };
  return (
    <RNHostView matchContents={{ vertical: true }} modifiers={[fillMaxWidth()]}>
      <View style={styles.slot}>
        {state.kind === "ad" ? <AdCard key={state.ad.responseId} ad={state.ad} c={c} /> : (
          <View style={[styles.card, styles.empty, { borderColor: c.line, borderStyle: state.kind === "placeholder" ? "dashed" : "solid" }]}>
            {state.kind === "placeholder" ? <Text style={{ color: c.muted, fontSize: 13 }}>Ad placeholder · native</Text> : null}
          </View>
        )}
      </View>
    </RNHostView>
  );
}

function AdCard({ ad, c }: { ad: NativeAd; c: Record<"text" | "muted" | "line" | "card" | "button" | "onButton", string> }) {
  const sdk = adsSdk();
  if (!sdk) return null;
  const { NativeAdView, NativeAsset, NativeAssetType, NativeMediaView } = sdk;
  const by = ad.advertiser ? { type: NativeAssetType.ADVERTISER, text: ad.advertiser } : ad.store ? { type: NativeAssetType.STORE, text: ad.store } : null;
  return (
    <NativeAdView nativeAd={ad} style={[styles.card, { borderColor: c.line, backgroundColor: c.card }]}>
      {/* The right side stays empty: the SDK draws the AdChoices icon in that corner. */}
      <View style={styles.top}>
        <Text style={[styles.badge, { color: c.muted, borderColor: c.muted }]}>Ad</Text>
        {by ? (
          <NativeAsset assetType={by.type}>
            <Text numberOfLines={1} style={[styles.by, { color: c.muted }]}>{by.text}</Text>
          </NativeAsset>
        ) : null}
      </View>
      <NativeMediaView resizeMode="contain" style={styles.media} />
      <View style={styles.row}>
        {ad.icon ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: ad.icon.url }} style={styles.icon} />
          </NativeAsset>
        ) : null}
        <View style={styles.words}>
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text numberOfLines={1} style={[styles.headline, { color: c.text }]}>{ad.headline}</Text>
          </NativeAsset>
          {ad.body ? (
            <NativeAsset assetType={NativeAssetType.BODY}>
              <Text numberOfLines={2} style={[styles.body, { color: c.muted }]}>{ad.body}</Text>
            </NativeAsset>
          ) : null}
        </View>
      </View>
      {ad.callToAction ? (
        <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
          <Text numberOfLines={1} style={[styles.cta, { color: c.onButton, backgroundColor: c.button }]}>{ad.callToAction}</Text>
        </NativeAsset>
      ) : null}
    </NativeAdView>
  );
}

const styles = StyleSheet.create({
  slot: { paddingVertical: 14 }, // keeps the ad apart from the tappable cards around it
  card: { height: 326, borderRadius: 12, borderWidth: 1, padding: 14, gap: 10, overflow: "hidden" },
  empty: { alignItems: "center", justifyContent: "center" },
  top: { flexDirection: "row", alignItems: "center", gap: 8, height: 20, paddingRight: 32 },
  badge: { fontSize: 11, fontWeight: "700", borderWidth: 1, borderRadius: 4, paddingHorizontal: 5 },
  by: { flexShrink: 1, fontSize: 12 },
  media: { width: "100%", height: 150, aspectRatio: undefined },
  row: { flexDirection: "row", alignItems: "center", gap: 12, height: 56 },
  icon: { width: 44, height: 44, borderRadius: 8 },
  words: { flex: 1 },
  headline: { fontSize: 15, fontWeight: "700" },
  body: { fontSize: 12, lineHeight: 16 },
  cta: { height: 40, lineHeight: 40, borderRadius: 20, textAlign: "center", fontSize: 14, fontWeight: "700", overflow: "hidden" },
});
