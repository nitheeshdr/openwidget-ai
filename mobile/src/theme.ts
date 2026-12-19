/** The few colors that live outside Compose (splash, logo wordmark). Everything else comes from the Material 3 theme. */
import { SEED } from "./ui";

export const BRAND = SEED; // Material 3 blue; the whole tonal palette is generated from it
export const ON_BRAND = "#FFFFFF";
export const ON_BRAND_MUTED = "rgba(255,255,255,0.78)";
/** Material 3 onSurface for a blue-seeded scheme, light and dark. */
export const WORDMARK = { light: "#242424", dark: "#EBEBEB" } as const;

/** Colours for the floating bottom bar: paper and ink (Naazhi tokens). */
export const NAV = {
  light: { glass: "#FFFFFF", edge: "#EBEBEB", pill: "rgba(36,36,36,0.08)", text: "#242424", accent: "#242424" },
  dark: { glass: "#232323", edge: "#2E2E2E", pill: "rgba(235,235,235,0.10)", text: "#EBEBEB", accent: "#EBEBEB" },
} as const;
