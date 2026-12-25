/**
 * Firebase Analytics + Crashlytics. These are native modules: they're missing in Expo Go and in builds
 * made before they were added, so everything here quietly does nothing in that case.
 */
import { FOSS } from "./config";

type Props = Record<string, string | number | boolean>;

interface Native {
  analytics: () => { logEvent: (name: string, params?: Record<string, string | number>) => Promise<void>; setAnalyticsCollectionEnabled: (v: boolean) => Promise<void> };
  crashlytics: () => { recordError: (e: Error) => void; setCrashlyticsCollectionEnabled: (v: boolean) => Promise<void>; log: (m: string) => void };
}

let native: Native | null | undefined;
function fb(): Native | null {
  if (native !== undefined) return native;
  if (FOSS) return (native = null);
  try {
    const analytics = require("@react-native-firebase/analytics").default;
    const crashlytics = require("@react-native-firebase/crashlytics").default;
    native = { analytics, crashlytics };
  } catch {
    native = null;
  }
  return native;
}

const safe = (fn: () => unknown) => {
  try {
    const r = fn();
    if (r && typeof (r as Promise<unknown>).catch === "function") (r as Promise<unknown>).catch(() => undefined);
  } catch {
    // monitoring must never break the app
  }
};

/** Follows the "Share anonymous usage" switch in Settings. */
export function setFirebaseEnabled(on: boolean) {
  const n = fb();
  if (!n) return;
  safe(() => n.analytics().setAnalyticsCollectionEnabled(on));
  safe(() => n.crashlytics().setCrashlyticsCollectionEnabled(on));
}

export function firebaseEvent(type: string, props?: Props) {
  const n = fb();
  if (!n) return;
  const params: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(props ?? {})) params[k.slice(0, 40)] = typeof v === "boolean" ? (v ? 1 : 0) : v;
  safe(() => n.analytics().logEvent(type.slice(0, 40), params));
}

let hooked = false;
/** Sends uncaught JS errors to Crashlytics, then lets the normal handler run. */
export function initCrashReporting() {
  const n = fb();
  if (!n || hooked) return;
  hooked = true;
  const g = globalThis as unknown as { ErrorUtils?: { getGlobalHandler: () => (e: Error, fatal?: boolean) => void; setGlobalHandler: (h: (e: Error, fatal?: boolean) => void) => void } };
  const prev = g.ErrorUtils?.getGlobalHandler();
  g.ErrorUtils?.setGlobalHandler((e, fatal) => {
    safe(() => n.crashlytics().recordError(e));
    prev?.(e, fatal);
  });
}
