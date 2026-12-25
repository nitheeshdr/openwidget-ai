import { Box, SnackbarHost, Surface, type SnackbarHostRef } from "@expo/ui/jetpack-compose";
import { align, fillMaxSize, fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, StyleSheet, View, useColorScheme } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { AdsProvider, useAds } from "./src/ads/AdsProvider";
import { AnchoredBanner } from "./src/ads/AnchoredBanner";
import { track } from "./src/analytics";
import { initCrashReporting } from "./src/firebase";
import { Splash } from "./src/components/Splash";
import Home from "./src/screens/Home";
import Onboarding from "./src/screens/Onboarding";
import Settings from "./src/screens/Settings";
import Studio from "./src/screens/Studio";
import Templates from "./src/screens/Templates";
import { FloatingNav, NAV_SPACE } from "./src/components/FloatingNav";
import { AppProvider, useApp, type SettingsPage } from "./src/state";
import { AppHost } from "./src/ui";

// Index = screen order. The bar shows Widgets, Templates and Settings in the capsule, and Create (build + chat in one) as its own round button.
const TABS = [
  { key: "widgets", label: "Widgets", icon: "widgets" as const, index: 0 },
  { key: "create", label: "Create", icon: "flare" as const, index: 1 },
  { key: "settings", label: "Settings", icon: "settings" as const, index: 2 },
  { key: "templates", label: "Templates", icon: "templates" as const, index: 3 },
];
const SCREENS = [Home, Studio, Settings, Templates];
const BAR_TABS = [TABS[0], TABS[3], TABS[2]];

/** Material 3 snackbar for toasts (with optional action). */
function Toasts({ bottom }: { bottom: number }) {
  const { toast, hideToast } = useApp();
  const ref = useRef<SnackbarHostRef>(null);
  useEffect(() => {
    if (!toast) return;
    void (async () => {
      const result = await ref.current?.showSnackbar({
        message: toast.msg,
        actionLabel: toast.action?.label,
        duration: toast.action ? "long" : "short",
      });
      if (result === "actionPerformed") toast.action?.run();
      hideToast();
    })();
  }, [toast, hideToast]);
  return (
    <AppHost matchContents={{ vertical: true }} style={{ position: "absolute", left: 0, right: 0, bottom }}>
      <Box modifiers={[align("bottomCenter"), fillMaxWidth()]}>
        <SnackbarHost ref={ref} />
      </Box>
    </AppHost>
  );
}

/** Theme-coloured page background: the Material 3 surface, so light/dark follow the palette with no hex values. */
function Background() {
  return (
    <AppHost style={StyleSheet.absoluteFill}>
      <Surface modifiers={[fillMaxSize()]}>
        <Box modifiers={[fillMaxSize()]} />
      </Surface>
    </AppHost>
  );
}

/** Settings pages without a banner: paying, and privacy choices (where "Delete all my data" is). */
const NO_AD_PAGES: (SettingsPage | null)[] = ["billing", "privacy"];

/**
 * The tab screens, with the banner docked under Widgets, Templates and Settings. While ads are on, those also end above
 * the tab bar, so the bar never covers an ad. Create has no banner: it would sit right under the message box.
 */
function Screens({ tab, kb, bottomInset, onAdHeight }: { tab: number; kb: number; bottomInset: number; onAdHeight: (h: number) => void }) {
  const { status } = useAds();
  const { settingsPage } = useApp();
  const banner = tab === 0 || tab === 3 || (tab === 2 && !NO_AD_PAGES.includes(settingsPage));
  const aboveBar = tab === 1 || status !== "off";
  return (
    <View style={{ flex: 1, paddingBottom: kb > 0 ? kb : aboveBar ? NAV_SPACE + bottomInset : 0 }}>
      <View style={{ flex: 1 }}>
        {/* Keep every tab mounted so Create/Chat state survives tab switches. */}
        {SCREENS.map((Screen, i) => (
          <View key={TABS[i].key} style={{ flex: 1, display: tab === i ? "flex" : "none" }}>
            <Screen />
          </View>
        ))}
      </View>
      <AnchoredBanner visible={banner && kb === 0} onHeight={onAdHeight} />
    </View>
  );
}

function Shell() {
  const system = useColorScheme();
  // Android is edge to edge, so the keyboard just covers the window. Lift the page by exactly its height.
  const [kb, setKb] = useState(0);
  useEffect(() => {
    const a = Keyboard.addListener("keyboardDidShow", (e) => setKb(e.endCoordinates.height));
    const b = Keyboard.addListener("keyboardDidHide", () => setKb(0));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  const insets = useSafeAreaInsets();
  const { ready, onboarded, themeMode, tab, goTab, plan } = useApp();
  const [splashDone, setSplashDone] = useState(false);
  const endSplash = useCallback(() => setSplashDone(true), []);
  const [adHeight, setAdHeight] = useState(0);
  const dark = themeMode === "system" ? system === "dark" : themeMode === "dark";

  useEffect(() => {
    if (onboarded) track("tab_view", { tab: TABS[tab].key });
  }, [tab, onboarded]);


  const body = !ready ? null : !onboarded ? (
    <View style={{ flex: 1 }}>
      <Onboarding />
    </View>
  ) : null;
  if (!ready || !onboarded) {
    return (
      <View style={{ flex: 1 }}>
        <Background />
        <StatusBar style={splashDone ? (dark ? "light" : "dark") : "dark"} />
        {body}
        {!splashDone ? <Splash ready={ready} onDone={endSplash} /> : null}
      </View>
    );
  }

  // Ads are for the Free plan only. Until the server answers, go by the plan it gave last time, so ads can load
  // during the splash screen. While the plan was never known show none, so Pro users never see one.
  return (
    <AdsProvider enabled={plan === "free"} canPrompt={splashDone}>
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Background />
      <StatusBar style={dark ? "light" : "dark"} />
      <Screens tab={tab} kb={kb} bottomInset={insets.bottom} onAdHeight={setAdHeight} />

      <FloatingNav tabs={BAR_TABS} action={TABS[1]} current={tab} onGo={goTab} />
      {/* a message must never cover the ad */}
      <Toasts bottom={adHeight ? NAV_SPACE + insets.bottom + adHeight + 8 : 100} />
      {!splashDone ? <Splash ready onDone={endSplash} /> : null}
    </View>
    </AdsProvider>
  );
}

initCrashReporting();

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Shell />
      </AppProvider>
    </SafeAreaProvider>
  );
}
