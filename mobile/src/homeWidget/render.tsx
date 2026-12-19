import React from "react";
import { FlexWidget, TextWidget } from "react-native-android-widget";
import type { Block, StoredWidget, WidgetColor } from "../types";

// Home-screen widgets are drawn by Android itself (no Compose, no theme hooks), so they carry a fixed
// Material 3 tonal palette generated from the same blue seed as the app.
const PAL: Record<"light" | "dark", Record<WidgetColor, { bg: string; fg: string; accent: string; track: string }>> = {
  light: {
    primary: { bg: "#D8E2FF", fg: "#001A41", accent: "#0957D0", track: "#B0C6FF" },
    secondary: { bg: "#DCE2F9", fg: "#151B2C", accent: "#575E71", track: "#C0C6DC" },
    tertiary: { bg: "#FAD8FD", fg: "#29132F", accent: "#725572", track: "#E0BCE3" },
    error: { bg: "#FFDAD6", fg: "#410002", accent: "#BA1A1A", track: "#FFB4AB" },
    neutral: { bg: "#E8E7EB", fg: "#1A1B20", accent: "#0957D0", track: "#C4C6D0" },
  },
  dark: {
    primary: { bg: "#00419D", fg: "#D8E2FF", accent: "#B0C6FF", track: "#1F5BC4" },
    secondary: { bg: "#404659", fg: "#DCE2F9", accent: "#C0C6DC", track: "#575E71" },
    tertiary: { bg: "#593D5A", fg: "#FAD8FD", accent: "#E0BCE3", track: "#725572" },
    error: { bg: "#93000A", fg: "#FFDAD6", accent: "#FFB4AB", track: "#BA1A1A" },
    neutral: { bg: "#292A2D", fg: "#E3E2E6", accent: "#B0C6FF", track: "#44474F" },
  },
};

const SIZES = { display: 34, headline: 26, title: 20, body: 15, label: 12 } as const;

function daysUntil(iso: string) {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.ceil((t - Date.now()) / 864e5);
}

function BlockView({ b, i, w, p }: { b: Block; i: number; w: StoredWidget; p: (typeof PAL)["light"]["primary"] }) {
  const text = (t: string, size: number, weight: "400" | "500" | "700" | "800" = "400", color = p.fg) => (
    <TextWidget text={t} style={{ fontSize: size, color, fontWeight: weight }} />
  );
  switch (b.type) {
    case "text":
      return text(b.text, SIZES[b.style ?? "body"], b.style === "body" || b.style === "label" ? "400" : "700");
    case "stat":
      return (
        <FlexWidget style={{ flexDirection: "column" }}>
          {text(b.label, 12, "500")}
          {text(`${b.value}${b.unit ? ` ${b.unit}` : ""}`, 30, "800")}
          {b.hint ? text(b.hint, 12) : null}
        </FlexWidget>
      );
    case "clock":
      return text(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: b.format !== "24h" }), 34, "800");
    case "date":
      return text(new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }), 16, "500");
    case "countdown": {
      const d = daysUntil(b.target);
      return (
        <FlexWidget style={{ flexDirection: "column" }}>
          {text(b.label, 12, "500")}
          {text(d == null ? "–" : d > 0 ? `${d} day${d === 1 ? "" : "s"}` : d === 0 ? "Today" : `${-d}d ago`, 30, "800")}
        </FlexWidget>
      );
    }
    case "checklist":
      return (
        <FlexWidget style={{ flexDirection: "column" }}>
          {b.items.map((item, n) => {
            const done = w.state.checks[`${i}:${n}`] ?? item.done ?? false;
            return text(`${done ? "☑" : "☐"}  ${item.text}`, 14, "400", done ? p.accent : p.fg);
          })}
        </FlexWidget>
      );
    case "todo": {
      const items = w.state.lists?.[i] ?? (b.items ?? []).map((t, n) => ({ id: `seed-${n}`, text: t, done: false }));
      const open = items.filter((x) => !x.done);
      return (
        <FlexWidget style={{ flexDirection: "column" }}>
          {text(`${open.length} to do`, 12, "500")}
          {items.slice(0, 5).map((item) => text(`${item.done ? "☑" : "☐"}  ${item.text}`, 14, "400", item.done ? p.accent : p.fg))}
          {items.length > 5 ? text(`+${items.length - 5} more`, 12) : null}
        </FlexWidget>
      );
    }
    case "progress": {
      const v = Math.max(0, Math.min(100, b.value));
      return (
        <FlexWidget style={{ flexDirection: "column", width: "match_parent" }}>
          {text(`${b.label} · ${Math.round(v)}%`, 12, "500")}
          <FlexWidget style={{ flexDirection: "row", width: "match_parent", height: 10, borderRadius: 5, backgroundColor: p.track, marginTop: 4 }}>
            <FlexWidget style={{ flex: Math.max(v, 0.01), height: 10, borderRadius: 5, backgroundColor: p.accent }} />
            <FlexWidget style={{ flex: Math.max(100 - v, 0.01), height: 10 }} />
          </FlexWidget>
        </FlexWidget>
      );
    }
    case "quote":
      return (
        <FlexWidget style={{ flexDirection: "column" }}>
          {text(`“${b.text}”`, 16, "500")}
          {b.author ? text(`— ${b.author}`, 12) : null}
        </FlexWidget>
      );
    case "counter":
      return (
        <FlexWidget style={{ flexDirection: "column" }}>
          {text(b.label, 12, "500")}
          {text(String(w.state.counters[i] ?? b.start ?? 0), 34, "800")}
        </FlexWidget>
      );
    case "emoji":
      return text(b.emoji, 36);
    default:
      return null;
  }
}

function one(w: StoredWidget, mode: "light" | "dark") {
  const p = PAL[mode][w.spec.color ?? "primary"];
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{ width: "match_parent", height: "match_parent", backgroundColor: p.bg, borderRadius: 28, padding: 16, flexDirection: "column", justifyContent: "space-between" }}>
      <TextWidget text={w.spec.title} style={{ fontSize: 13, color: p.accent, fontWeight: "700" }} />
      <FlexWidget style={{ flexDirection: "column", width: "match_parent" }}>
        {w.spec.blocks.slice(0, 4).map((b, i) => (
          <FlexWidget key={i} style={{ marginTop: i ? 6 : 0, width: "match_parent" }}>
            <BlockView b={b} i={i} w={w} p={p} />
          </FlexWidget>
        ))}
      </FlexWidget>
    </FlexWidget>
  );
}

export const renderWidget = (w: StoredWidget) => ({ light: one(w, "light"), dark: one(w, "dark") });

export const renderEmpty = () => ({
  light: (
    <FlexWidget clickAction="OPEN_APP" style={{ width: "match_parent", height: "match_parent", backgroundColor: "#D8E2FF", borderRadius: 28, padding: 16, justifyContent: "center", alignItems: "center" }}>
      <TextWidget text="Open OpenWidget AI and choose “Add to home screen” on a widget." style={{ fontSize: 13, color: "#001A41" }} />
    </FlexWidget>
  ),
  dark: (
    <FlexWidget clickAction="OPEN_APP" style={{ width: "match_parent", height: "match_parent", backgroundColor: "#00419D", borderRadius: 28, padding: 16, justifyContent: "center", alignItems: "center" }}>
      <TextWidget text="Open OpenWidget AI and choose “Add to home screen” on a widget." style={{ fontSize: 13, color: "#D8E2FF" }} />
    </FlexWidget>
  ),
});
