import { Host, useMaterialColors } from "@expo/ui/jetpack-compose";
import React from "react";
import { useColorScheme } from "react-native";
import { isDarkMode, paletteFor } from "./look";
import { useApp } from "./state";

/** Material 3 blue: the brand mark's color (logo, splash). The UI itself is paper and ink. */
export const SEED = "#0957D0";

type HostProps = React.ComponentProps<typeof Host>;

/** Every Compose tree lives in a Host. This one applies the app-wide look: Naazhi's paper and ink, with the accent the person picked. */
export function AppHost(props: HostProps) {
  const { themeMode, accent } = useApp();
  const system = useColorScheme();
  const dark = isDarkMode(themeMode, system);
  return <Host colorScheme={dark ? "dark" : "light"} colorOverrides={paletteFor(themeMode, accent, system)} {...props} />;
}

export { useMaterialColors };
