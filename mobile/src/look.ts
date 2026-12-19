/** Naazhi's paper-and-ink look (apps/mobile/src/constants/theme.ts there), expressed as Material 3 color roles for the Compose host. */
import type { MaterialColors } from "@expo/ui/jetpack-compose";

export type ThemeMode = "system" | "light" | "cream" | "dark";
export type AccentId = "default" | "ocean" | "grove" | "iris" | "rose" | "teal" | "slate";
export const THEME_MODES: { v: ThemeMode; label: string }[] = [
  { v: "system", label: "Auto" },
  { v: "light", label: "Light" },
  { v: "cream", label: "Cream" },
  { v: "dark", label: "Dark" },
];
export const ACCENT_IDS: AccentId[] = ["default", "ocean", "grove", "iris", "rose", "teal", "slate"];
/** Swatches shown in Appearance (the light-scheme colors). */
export const ACCENT_SWATCH: Record<AccentId, string> = { default: "#242424", ocean: "#2f6fd0", grove: "#2e7d4f", iris: "#6a4fd6", rose: "#c0396f", teal: "#0f7c78", slate: "#4f6077" };
const ACCENT: Record<Exclude<AccentId, "default">, [string, string]> = {
  ocean: ["#2f6fd0", "#6aa5f5"], grove: ["#2e7d4f", "#55b783"], iris: ["#6a4fd6", "#a08cf6"], rose: ["#c0396f", "#ee78a6"], teal: ["#0f7c78", "#4cc0b9"], slate: ["#4f6077", "#9fb0c6"],
};

const BASES = {
  light: { paper: "#ffffff", side: "#f7f7f7", raised: "#ffffff", sunken: "#f0f0f0", ink: "#242424", ink2: "#5c5c5c", ink3: "#707070", line: "#ebebeb", line2: "#dedede" },
  cream: { paper: "#f5f4eb", side: "#efeee5", raised: "#fbfaf5", sunken: "#e9e8de", ink: "#23221e", ink2: "#5b5a54", ink3: "#6b6a63", line: "#e4e3da", line2: "#d5d4cb" },
  dark: { paper: "#191919", side: "#202020", raised: "#232323", sunken: "#2b2b2b", ink: "#ebebeb", ink2: "#b3b3b3", ink3: "#8a8a8a", line: "#2e2e2e", line2: "#3a3a3a" },
} as const;

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, share: number) => {
  const x = rgb(a);
  const y = rgb(b);
  return `#${x.map((v, i) => Math.round(v * share + y[i] * (1 - share)).toString(16).padStart(2, "0")).join("")}`;
};

/** "cream" is a light scheme with warm paper. */
export const isDarkMode = (mode: ThemeMode, system: "light" | "dark" | null | undefined) => (mode === "system" ? system === "dark" : mode === "dark");

export function paletteFor(mode: ThemeMode, accent: AccentId, system: "light" | "dark" | null | undefined): Partial<MaterialColors> {
  const scheme = mode === "system" ? (system === "dark" ? "dark" : "light") : mode;
  const dark = scheme === "dark";
  const B = BASES[scheme];
  const a = accent === "default" ? B.ink : ACCENT[accent][dark ? 1 : 0];
  const onA = accent === "default" ? B.paper : dark ? B.paper : "#ffffff";
  const container = accent === "default" ? B.sunken : mix(a, B.paper, 0.14);
  const err = dark ? "#f47682" : "#bc2a41";
  return {
    primary: a as `#${string}`, onPrimary: onA as `#${string}`, primaryContainer: container as `#${string}`, onPrimaryContainer: B.ink,
    inversePrimary: a as `#${string}`,
    secondary: B.ink2, onSecondary: B.paper, secondaryContainer: B.sunken, onSecondaryContainer: B.ink,
    tertiary: B.ink3, onTertiary: B.paper, tertiaryContainer: B.sunken, onTertiaryContainer: B.ink,
    background: B.paper, onBackground: B.ink, surface: B.paper, onSurface: B.ink, surfaceVariant: B.side, onSurfaceVariant: B.ink2, surfaceTint: a as `#${string}`,
    inverseSurface: B.ink, inverseOnSurface: B.paper,
    error: err as `#${string}`, onError: "#ffffff", errorContainer: mix("#b9614f", B.raised, 0.14) as `#${string}`, onErrorContainer: mix("#b9614f", B.ink, 0.78) as `#${string}`,
    outline: B.line2, outlineVariant: B.line,
    surfaceBright: B.paper, surfaceDim: B.sunken, surfaceContainerLowest: B.paper, surfaceContainerLow: B.side, surfaceContainer: B.side, surfaceContainerHigh: B.sunken, surfaceContainerHighest: B.sunken,
  };
}
