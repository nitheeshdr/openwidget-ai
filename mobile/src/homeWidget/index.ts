import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { requestPinWidget, requestWidgetUpdate, type WidgetTaskHandlerProps } from "react-native-android-widget";
import type { StoredWidget } from "../types";
import { renderEmpty, renderWidget } from "./render";

/** Must match the widget `name` in app.json (react-native-android-widget plugin). */
export const WIDGET_NAME = "OpenWidget";
const MAP = "home_widget_map_v1"; // Android widget id -> app widget id
const PENDING = "home_widget_pending_v1"; // the widget the user just asked to pin
const WIDGETS = "widgets_v1"; // same key the app stores its widgets under

const read = async <T,>(key: string, fallback: T): Promise<T> => {
  try {
    const s = await AsyncStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
};

const pick = (list: StoredWidget[], id?: string) => list.find((w) => w.id === id) ?? null;

/** Draws (or redraws) one Android widget instance from the app's saved widgets. */
async function draw(androidId: number, props?: { assignNewest?: boolean }) {
  const list = await read<StoredWidget[]>(WIDGETS, []);
  const map = await read<Record<string, string>>(MAP, {});
  let target = pick(list, map[androidId]);
  if (!target) {
    const pending = await AsyncStorage.getItem(PENDING);
    target = pick(list, pending ?? undefined) ?? (props?.assignNewest ? [...list].sort((a, b) => b.createdAt - a.createdAt)[0] ?? null : null);
    if (target) {
      map[androidId] = target.id;
      await AsyncStorage.setItem(MAP, JSON.stringify(map));
      if (pending) await AsyncStorage.removeItem(PENDING);
    }
  }
  return target ? renderWidget(target) : renderEmpty();
}

/** Headless task: Android asks us to draw / redraw / forget a home-screen widget. */
export async function widgetTaskHandler({ widgetAction, widgetInfo, renderWidget: render }: WidgetTaskHandlerProps) {
  if (widgetAction === "WIDGET_DELETED") {
    const map = await read<Record<string, string>>(MAP, {});
    delete map[widgetInfo.widgetId];
    await AsyncStorage.setItem(MAP, JSON.stringify(map));
    return;
  }
  if (widgetAction === "WIDGET_CLICK") return;
  render(await draw(widgetInfo.widgetId, { assignNewest: widgetAction === "WIDGET_ADDED" }));
}

/** Asks the launcher to add this widget to the home screen. "unsupported" in Expo Go or on launchers that can't pin. */
export async function addToHomeScreen(w: StoredWidget): Promise<"requested" | "unsupported"> {
  if (Platform.OS !== "android") return "unsupported";
  try {
    await AsyncStorage.setItem(PENDING, w.id);
    const ok = await requestPinWidget({ widgetName: WIDGET_NAME });
    if (!ok) await AsyncStorage.removeItem(PENDING);
    return ok ? "requested" : "unsupported";
  } catch {
    await AsyncStorage.removeItem(PENDING);
    return "unsupported";
  }
}

/** Redraws every widget already on the home screen (call after the app's widgets change). */
export async function refreshHomeWidgets() {
  if (Platform.OS !== "android") return;
  try {
    await requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget: (info) => draw(info.widgetId) });
  } catch {
    /* no native module (Expo Go) or no widgets placed: nothing to refresh */
  }
}
