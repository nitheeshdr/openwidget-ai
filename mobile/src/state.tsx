import AsyncStorage from "@react-native-async-storage/async-storage";
import { refreshHomeWidgets } from "./homeWidget";
import * as SecureStore from "expo-secure-store";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ApiError, api, clearToken } from "./api";
import { setAnalyticsEnabled, track } from "./analytics";
import { APP_VERSION, fetchLatestRelease, isNewer, type ReleaseInfo } from "./github";
import { fromPlay, startPlayUpdate } from "./playUpdate";
import { uid, type ChatMsg, type Credits, type Draft, type HistoryItem, type Me, type StoredWidget, type WidgetSpec, type WidgetState } from "./types";

export type ThemeMode = "system" | "light" | "dark";
export type PaletteId = "blue" | "violet" | "green" | "orange" | "rose" | "dynamic";
export type SettingsPage = "billing" | "appearance" | "source" | "updates" | "privacy" | "about";
export type ContrastId = "standard" | "medium" | "high";
export interface Toast {
  msg: string;
  action?: { label: string; run: () => void };
}

interface Ctx {
  ready: boolean;
  onboarded: boolean;
  finishOnboarding: () => Promise<void>;
  themeMode: ThemeMode;
  setThemeMode: (m: ThemeMode) => void;
  palette: PaletteId;
  setPalette: (p: PaletteId) => void;
  contrast: ContrastId;
  setContrast: (c: ContrastId) => void;
  autoUpdate: boolean;
  setAutoUpdate: (v: boolean) => void;
  update: ReleaseInfo | null;
  checkUpdate: () => Promise<ReleaseInfo | null>;
  analytics: boolean;
  setAnalytics: (v: boolean) => void;
  me: Me | null;
  /** The plan from the server or, until it answers, the last one it gave. Null when it was never known. */
  plan: Me["plan"] | null;
  refreshMe: () => Promise<void>;
  setCredits: (c: Credits) => void;
  byok: string | null;
  saveByok: (k: string | null) => Promise<void>;
  widgets: StoredWidget[];
  addWidget: (spec: WidgetSpec, prompt: string) => boolean;
  updateWidget: (id: string, spec: WidgetSpec) => void;
  patchWidgetState: (id: string, fn: (s: WidgetState) => WidgetState) => void;
  removeWidget: (id: string) => void;
  restoreWidget: (w: StoredWidget) => void;
  duplicateWidget: (id: string) => boolean;
  togglePin: (id: string) => void;
  history: HistoryItem[];
  saveHistory: (item: HistoryItem) => void;
  deleteHistory: (id: string) => void;
  clearHistory: (kind: HistoryItem["kind"]) => void;
  chat: ChatMsg[];
  setChat: React.Dispatch<React.SetStateAction<ChatMsg[]>>;
  /** The open Settings sub-page, or null for the main list. */
  settingsPage: SettingsPage | null;
  setSettingsPage: (p: SettingsPage | null) => void;
  tab: number;
  goTab: (n: number) => void;
  draft: Draft | null;
  setDraft: (d: Draft | null) => void;
  toast: Toast | null;
  showToast: (msg: string, action?: Toast["action"]) => void;
  hideToast: () => void;
  handleError: (e: unknown) => void;
  resetAll: () => Promise<void>;
}

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("AppProvider missing");
  return c;
};

const K = { widgets: "widgets_v1", chat: "chat_v1", settings: "settings_v1", history: "history_v1", plan: "plan_v1" };
const HISTORY_CAP = 40; // per kind
const BYOK_KEY = "byok_key";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [themeMode, setThemeModeState] = useState<ThemeMode>("light");
  const [palette, setPaletteState] = useState<PaletteId>("blue");
  const [contrast, setContrastState] = useState<ContrastId>("standard");
  const [autoUpdate, setAutoUpdateState] = useState(true);
  const [update, setUpdate] = useState<ReleaseInfo | null>(null);
  const [analytics, setAnalyticsState] = useState(true);
  const [me, setMe] = useState<Me | null>(null);
  const [lastPlan, setLastPlan] = useState<Me["plan"] | null>(null);
  const plan = me?.plan ?? lastPlan;
  const feat = me?.pricing.features;
  const [byokStored, setByok] = useState<string | null>(null);
  const byok = feat && feat.byok === false ? null : byokStored; // the admin can switch bring-your-own-key off
  const [widgets, setWidgets] = useState<StoredWidget[]>([]);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [tab, setTab] = useState(0);
  const [settingsPage, setSettingsPage] = useState<SettingsPage | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const loaded = useRef(false);

  const refreshMe = useCallback(async () => {
    try {
      setMe(await api<Me>("/api/me"));
    } catch {
      /* offline: keep last known */
    }
  }, []);

  // Load everything from the device once.
  useEffect(() => {
    (async () => {
      const [w, c, s, key, h, p] = await Promise.all([
        AsyncStorage.getItem(K.widgets),
        AsyncStorage.getItem(K.chat),
        AsyncStorage.getItem(K.settings),
        SecureStore.getItemAsync(BYOK_KEY).catch(() => null),
        AsyncStorage.getItem(K.history),
        AsyncStorage.getItem(K.plan),
      ]);
      if (p === "free" || p === "pro") setLastPlan(p);
      if (h) setHistory(JSON.parse(h));
      if (w) setWidgets(JSON.parse(w));
      if (c) setChat(JSON.parse(c));
      if (s) {
        const j = JSON.parse(s);
        setOnboarded(!!j.onboarded);
        setThemeModeState(j.themeMode ?? "light");
        setPaletteState(j.palette ?? "blue");
        setContrastState(j.contrast ?? "standard");
        setAutoUpdateState(j.autoUpdate !== false);
        const a = j.analytics !== false;
        setAnalyticsState(a);
        setAnalyticsEnabled(a);
      }
      setByok(key);
      loaded.current = true;
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (ready && onboarded) void refreshMe();
  }, [ready, onboarded, refreshMe]);

  useEffect(() => {
    if (loaded.current) void AsyncStorage.setItem(K.widgets, JSON.stringify(widgets)).then(() => refreshHomeWidgets());
  }, [widgets]);
  useEffect(() => {
    if (loaded.current) void AsyncStorage.setItem(K.history, JSON.stringify(history));
  }, [history]);
  useEffect(() => {
    if (loaded.current) void AsyncStorage.setItem(K.chat, JSON.stringify(chat.slice(-60)));
  }, [chat]);

  useEffect(() => {
    if (!me?.plan) return;
    setLastPlan(me.plan);
    void AsyncStorage.setItem(K.plan, me.plan);
  }, [me?.plan]);

  // Stable identities: screens save history from effects, so these must not change when history does.
  const saveHistory = useCallback((item: HistoryItem) => {
    setHistory((h) => {
      const rest = h.filter((x) => x.id !== item.id);
      const same = rest.filter((x) => x.kind === item.kind).sort((a, b) => b.ts - a.ts).slice(0, HISTORY_CAP - 1);
      return [item, ...same, ...rest.filter((x) => x.kind !== item.kind)];
    });
  }, []);
  const deleteHistory = useCallback((id: string) => setHistory((h) => h.filter((x) => x.id !== id)), []);
  const clearHistory = useCallback((kind: HistoryItem["kind"]) => setHistory((h) => h.filter((x) => x.kind !== kind)), []);

  const persistSettings = useCallback((patch: object) => {
    void AsyncStorage.getItem(K.settings).then((s) =>
      AsyncStorage.setItem(K.settings, JSON.stringify({ ...(s ? JSON.parse(s) : {}), ...patch })),
    );
  }, []);

  /** Asks GitHub for the latest release; stores it only when it is newer than this build. Throws on network/GitHub errors. */
  const checkUpdate = useCallback(async () => {
    const r = await fetchLatestRelease();
    const newer = isNewer(r.version, APP_VERSION) ? r : null;
    setUpdate(newer);
    return newer;
  }, []);

  // Silent update check on launch: Google Play for Play installs, GitHub releases otherwise.
  // Failures are ignored; the Updates page reports them on demand.
  useEffect(() => {
    if (!ready || !onboarded || !autoUpdate) return;
    if (fromPlay) {
      startPlayUpdate().catch(() => undefined);
      return;
    }
    checkUpdate()
      .then((r) => r && setToast({ msg: `Version ${r.version} is available`, action: { label: "View", run: () => void import("expo-web-browser").then((w) => w.openBrowserAsync(r.url)) } }))
      .catch(() => undefined);
  }, [ready, onboarded, autoUpdate, checkUpdate]);

  const showToast = useCallback((msg: string, action?: Toast["action"]) => setToast({ msg, action }), []);
  const goTab = useCallback((n: number) => setTab(n), []);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      onboarded,
      finishOnboarding: async () => {
        setOnboarded(true);
        persistSettings({ onboarded: true });
        track("onboarding_done");
      },
      themeMode,
      setThemeMode: (m) => {
        setThemeModeState(m);
        persistSettings({ themeMode: m });
      },
      palette,
      setPalette: (p) => {
        setPaletteState(p);
        persistSettings({ palette: p });
      },
      contrast,
      setContrast: (c) => {
        setContrastState(c);
        persistSettings({ contrast: c });
      },
      autoUpdate,
      setAutoUpdate: (v) => {
        setAutoUpdateState(v);
        persistSettings({ autoUpdate: v });
      },
      update,
      checkUpdate,
      analytics,
      setAnalytics: (v) => {
        setAnalyticsState(v);
        setAnalyticsEnabled(v);
        persistSettings({ analytics: v });
      },
      me,
      plan,
      refreshMe,
      setCredits: (credits) => setMe((m) => (m ? { ...m, credits } : m)),
      byok,
      saveByok: async (k) => {
        if (k) await SecureStore.setItemAsync(BYOK_KEY, k);
        else await SecureStore.deleteItemAsync(BYOK_KEY);
        setByok(k);
        track(k ? "byok_added" : "byok_removed");
      },
      widgets,
      addWidget: (spec, prompt) => {
        const max = me?.maxWidgets ?? 6;
        if (widgets.length >= max) {
          setToast({
            msg: `Your plan holds ${max} widgets. ${feat && feat.subscription === false ? "" : "Go Pro for more."}`,
            action: feat && feat.subscription === false ? undefined : { label: "See plans", run: () => { setSettingsPage("billing"); setTab(2); } },
          });
          return false;
        }
        setWidgets((w) => [{ id: uid(), spec, prompt, createdAt: Date.now(), state: { counters: {}, checks: {} } }, ...w]);
        track("widget_added", { blocks: spec.blocks.length });
        return true;
      },
      updateWidget: (id, spec) => setWidgets((w) => w.map((x) => (x.id === id ? { ...x, spec, state: { counters: {}, checks: {} } } : x))),
      patchWidgetState: (id, fn) => setWidgets((w) => w.map((x) => (x.id === id ? { ...x, state: fn(x.state) } : x))),
      removeWidget: (id) => setWidgets((w) => w.filter((x) => x.id !== id)),
      restoreWidget: (w) => setWidgets((all) => (all.some((x) => x.id === w.id) ? all : [w, ...all])),
      duplicateWidget: (id) => {
        const src = widgets.find((x) => x.id === id);
        if (!src) return false;
        const max = me?.maxWidgets ?? 6;
        if (widgets.length >= max) {
          setToast({ msg: `Your plan holds ${max} widgets. ${feat && feat.subscription === false ? "" : "Go Pro for more."}`, action: feat && feat.subscription === false ? undefined : { label: "See plans", run: () => { setSettingsPage("billing"); setTab(2); } } });
          return false;
        }
        setWidgets((w) => [{ ...src, id: uid(), pinned: false, createdAt: Date.now(), spec: { ...src.spec, title: `${src.spec.title} copy`.slice(0, 40) }, state: { counters: {}, checks: {} } }, ...w]);
        return true;
      },
      togglePin: (id) => setWidgets((w) => w.map((x) => (x.id === id ? { ...x, pinned: !x.pinned } : x))),
      history,
      saveHistory,
      deleteHistory,
      clearHistory,
      chat,
      setChat,
      settingsPage,
      setSettingsPage,
      tab,
      goTab,
      draft,
      setDraft,
      toast,
      showToast,
      hideToast: () => setToast(null),
      handleError: (e) => {
        if (e instanceof ApiError && e.code === "no_credits") {
          setToast({ msg: e.message, action: { label: "Get credits", run: () => { setSettingsPage("billing"); setTab(2); } } });
        } else {
          setToast({ msg: e instanceof Error ? e.message : "Something went wrong" });
        }
      },
      resetAll: async () => {
        await Promise.all([
          AsyncStorage.multiRemove([K.widgets, K.chat, K.settings, K.history, K.plan]),
          SecureStore.deleteItemAsync(BYOK_KEY).catch(() => undefined),
          clearToken(),
        ]);
        setWidgets([]);
        setChat([]);
        setHistory([]);
        setMe(null);
        setLastPlan(null);
        setSettingsPage(null);
        setByok(null);
        setOnboarded(false);
        setTab(0);
      },
    }),
    [ready, onboarded, settingsPage, themeMode, palette, contrast, autoUpdate, update, checkUpdate, analytics, me, plan, byok, byokStored, widgets, chat, history, saveHistory, deleteHistory, clearHistory, tab, draft, toast, refreshMe, persistSettings, showToast, goTab],
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
