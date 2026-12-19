import { Host, useMaterialColors } from "@expo/ui/jetpack-compose";
import React from "react";
import { useApp } from "./state";

/** Material 3 blue; Material 3 generates the whole tonal palette from this seed. */
export const SEED = "#0957D0";

type HostProps = React.ComponentProps<typeof Host>;

/** Every Compose tree lives in a Host. This one applies the app-wide Material 3 theme. */
export const PALETTES = [
  { id: "blue", label: "Blue", seed: SEED },
  { id: "violet", label: "Violet", seed: "#6750A4" },
  { id: "green", label: "Green", seed: "#2E7D32" },
  { id: "orange", label: "Orange", seed: "#C75B00" },
  { id: "rose", label: "Rose", seed: "#B3261E" },
  { id: "dynamic", label: "Dynamic", seed: undefined },
] as const;
export const CONTRAST = { standard: 0, medium: 0.5, high: 1 } as const;

export function AppHost(props: HostProps) {
  const { themeMode, palette, contrast } = useApp();
  // "Dynamic" leaves the seed out so Android 12+ uses the wallpaper (Material You).
  const seed = PALETTES.find((p) => p.id === palette)?.seed;
  return <Host seedColor={seed} contrastLevel={CONTRAST[contrast]} colorScheme={themeMode === "system" ? undefined : themeMode} {...props} />;
}

export { useMaterialColors };
