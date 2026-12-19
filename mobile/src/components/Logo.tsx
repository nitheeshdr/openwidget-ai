import React from "react";
import { StyleSheet, Text, View, useColorScheme } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useApp } from "../state";
import { BRAND, WORDMARK } from "../theme";
import { LOGO_PATHS } from "./logoPaths";


/** The OpenWidget AI mark. Four Material 3 Expressive shapes; same geometry as brand/logo.svg. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Path d={LOGO_PATHS.tl} fill={BRAND} />
      <Path d={LOGO_PATHS.tr} fill={BRAND} />
      <Path d={LOGO_PATHS.bl} fill={BRAND} />
      <Path d={LOGO_PATHS.br} fill={BRAND} />
    </Svg>
  );
}

/** Mark + "OpenWidget AI" wordmark. */
export function Logo({ size = 36 }: { size?: number }) {
  const system = useColorScheme();
  const { themeMode } = useApp();
  const dark = themeMode === "system" ? system === "dark" : themeMode === "dark";
  return (
    <View style={styles.row}>
      <LogoMark size={size} />
      <Text style={[styles.word, { color: dark ? WORDMARK.dark : WORDMARK.light, fontSize: size * 0.58 }]}>
        OpenWidget <Text style={{ color: BRAND, fontWeight: "800" }}>AI</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  word: { fontWeight: "600" },
});
