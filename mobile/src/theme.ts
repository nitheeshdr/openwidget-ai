/** The few colors that live outside Compose (splash, logo wordmark). Everything else comes from the Material 3 theme. */
import { SEED } from "./ui";

export const BRAND = SEED; // Material 3 blue; the whole tonal palette is generated from it
export const ON_BRAND = "#FFFFFF";
export const ON_BRAND_MUTED = "rgba(255,255,255,0.78)";
/** Material 3 onSurface for a blue-seeded scheme, light and dark. */
export const WORDMARK = { light: "#1A1B20", dark: "#E3E2E6" } as const;

/** Colours for the floating bottom bar (glass capsule), as in GetFOSS. */
export const NAV = {
  light: { glass: "rgba(255,255,255,0.92)", edge: "rgba(0,0,0,0.07)", pill: "rgba(0,0,0,0.08)", text: "#1A1B20", accent: BRAND },
  dark: { glass: "rgba(34,36,40,0.92)", edge: "rgba(255,255,255,0.16)", pill: "rgba(255,255,255,0.14)", text: "#E3E2E6", accent: "#B0C6FF" },
} as const;
