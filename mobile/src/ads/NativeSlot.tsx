import { RNHostView, useMaterialColors } from "@expo/ui/jetpack-compose";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import React, { useEffect, useRef, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import type { NativeAd } from "react-native-google-mobile-ads";
import { useAds } from "./AdsProvider";
import { AD_UNITS } from "./config";
import { adsSdk } from "./sdk";

/** Google counts no revenue for a native ad first shown more than an hour after loading. */
const MAX_AGE_MS = 60 * 60_000;

export type NativeSlotState = { kind: "none" } | { kind: "placeholder" } | { kind: "loading" } | { kind: "ad"; ad: NativeAd };

/** Shortest wait before a failed slot asks again. */
const RETRY_MS = 60_000;

/**
 * Loads one native ad the first time `visible` is true and keeps it, so filtering or switching tabs never requests another.
 * Call it in the screen, not in the list item. A failed load is retried only when the screen is opened again, so a card
 * never appears under the user's finger while they are using the list.
 */
export function useNativeSlot(visible: boolean): NativeSlotState {
  const { status } = useAds();
  const [ad, setAd] = useState<NativeAd | null>(null);
  const [failed, setFailed] = useState(false);
  const failedAt = useRef(0);
  const requestedAt = useRef(0);
  const held = useRef<NativeAd | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      held.current?.destroy();
      held.current = null;
    };
  }, []);

  useEffect(() => {
    const sdk = adsSdk();
    if (!visible || status !== "ready" || !sdk || !AD_UNITS) return;
    if (failedAt.current) {
      if (Date.now() - failedAt.current < RETRY_MS) return;
      failedAt.current = 0;
      requestedAt.current = 0;
      setFailed(false);
    }
    if (requestedAt.current && Date.now() - requestedAt.current < MAX_AGE_MS) return;
    requestedAt.current = Date.now();
    sdk.NativeAd.createForAdRequest(AD_UNITS.native, {
      aspectRatio: sdk.NativeMediaAspectRatio.LANDSCAPE,
      adChoicesPlacement: sdk.NativeAdChoicesPlacement.TOP_RIGHT,
      startVideoMuted: true,
    })
      .then((next) => {
        if (!alive.current) return next.destroy();
        held.current?.destroy();
        held.current = next;
        setAd(next);
      })
      .catch((e) => {
        if (__DEV__) console.log("[ads] native:", e);
        if (!alive.current || held.current) return;
        failedAt.current = Date.now();
        setFailed(true);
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
