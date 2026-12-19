import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Keyboard, Pressable, StyleSheet, Text, useColorScheme, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { useMaterialColors } from "@expo/ui/jetpack-compose";
import { useApp } from "../state";
import { NAV } from "../theme";
import { AppHost } from "../ui";
import { NAV_ICONS, type NavIconName } from "./navIcons";

/** Space the screens keep free at the bottom for the bar. */
export const NAV_SPACE = 96;

// Same metrics as GetFOSS's FloatingTabBar.
const HEIGHT = 64;
const INSET = 6;
const EDGE = 16;
const GAP = 12;
const SEARCH = 56; // the split-off round button (Create here, Search in GetFOSS)
const PILL = HEIGHT - 8; // the highlight behind the current tab
const MAX_TAB = 96;

export interface NavTab {
  key: string;
  label: string;
  icon: NavIconName;
  index: number;
}

interface Palette {
  glass: string;
  edge: string;
  pill: string;
  active: string;
  idle: string;
  fab: string;
  onFab: string;
  fabOn: string;
  onFabOn: string;
}

/** Reads the live Material 3 palette (inside a Compose host) and hands it to the React Native bar. */
function Probe({ onPalette }: { onPalette: (p: Palette) => void }) {
  const m = useMaterialColors();
  useEffect(() => {
    onPalette({
      glass: String(m.surfaceContainerHigh),
      edge: String(m.outlineVariant),
      pill: String(m.secondaryContainer),
      active: String(m.onSecondaryContainer),
      idle: String(m.onSurfaceVariant),
      fab: String(m.primaryContainer),
      onFab: String(m.onPrimaryContainer),
      fabOn: String(m.primary),
      onFabOn: String(m.onPrimary),
    });
  }, [m, onPalette]);
  return null;
}

const Icon = ({ name, size = 24, color }: { name: NavIconName; size?: number; color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 960 960">
    <Path d={NAV_ICONS[name]} fill={color} />
  </Svg>
);

/**
 * A floating glass tab bar, ported from GetFOSS: a capsule of tabs (the current one highlighted,
 * in the accent colour) and the main action split off into its own circle.
 */
export function FloatingNav({ tabs, action, current, onGo }: { tabs: NavTab[]; action: NavTab; current: number; onGo: (index: number) => void }) {
  const system = useColorScheme();
  const { themeMode } = useApp();
  const dark = themeMode === "system" ? system === "dark" : themeMode === "dark";
  // until the live Material palette arrives, use the matching static one
  const fallback = NAV[dark ? "dark" : "light"];
  const [live, setLive] = useState<Palette | null>(null);
  const onPalette = useCallback((p: Palette) => setLive((prev) => (prev && JSON.stringify(prev) === JSON.stringify(p) ? prev : p)), []);
  const c: Palette = live ?? {
    glass: fallback.glass,
    edge: fallback.edge,
    pill: fallback.pill,
    active: fallback.accent,
    idle: fallback.text,
    fab: fallback.glass,
    onFab: fallback.text,
    fabOn: fallback.accent,
    onFabOn: fallback.glass,
  };
  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();

  // the keyboard covers the window on Android (edge to edge): get out of the way of inputs
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const b = Keyboard.addListener("keyboardDidHide", () => setTyping(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  const selected = Math.max(0, tabs.findIndex((t) => t.index === current));
  const onAction = current === action.index;

  const tab = Math.min(MAX_TAB, (screen - EDGE * 2 - GAP - SEARCH - INSET * 2) / tabs.length);
  const capsule = tab * tabs.length + INSET * 2;
  const start = (screen - capsule - GAP - SEARCH) / 2; // capsule + circle, centred

  const position = useRef(new Animated.Value(selected)).current; // the tab the highlight is behind
  const hidden = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(position, { toValue: selected, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [position, selected]);
  useEffect(() => {
    Animated.timing(hidden, { toValue: typing ? 1 : 0, duration: 160, useNativeDriver: true }).start();
  }, [hidden, typing]);

  const pillStyle = { transform: [{ translateX: Animated.add(INSET, Animated.multiply(position, tab)) }] };
  const wrapStyle = { opacity: Animated.subtract(1, hidden), transform: [{ translateY: Animated.multiply(hidden, 90) }] };

  const glass = { backgroundColor: c.glass, borderColor: c.edge };
  return (
    <Animated.View pointerEvents={typing ? "none" : "box-none"} style={[styles.wrap, { bottom: insets.bottom + 8 }, wrapStyle]}>
      <View style={[styles.capsule, glass, { width: capsule, transform: [{ translateX: start }] }]}>
        <View style={[styles.row, { width: capsule }]}>
          {!onAction && <Animated.View pointerEvents="none" style={[styles.pill, { width: tab, backgroundColor: c.pill }, pillStyle]} />}
          {tabs.map((t) => {
            const on = t.index === current;
            const tint = on ? c.active : c.idle;
            return (
              <Pressable
                key={t.key}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected: on }}
                onPress={() => onGo(t.index)}
                style={[styles.tab, { width: tab }]}>
                <Icon name={t.icon} color={tint} />
                <Text numberOfLines={1} style={[styles.label, { color: tint }]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View pointerEvents="none" style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}>
        <AppHost>
          <Probe onPalette={onPalette} />
        </AppHost>
      </View>
      <View style={[styles.slot, { left: start + capsule + GAP }]}>
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel={action.label}
          accessibilityState={{ selected: onAction }}
          onPress={() => onGo(action.index)}
          style={[styles.search, { backgroundColor: onAction ? c.fabOn : c.fab, borderColor: onAction ? c.fabOn : c.edge }]}>
          <Icon name={action.icon} size={26} color={onAction ? c.onFabOn : c.onFab} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const shadow = { borderWidth: 1 } as const; // outline only, no drop shadow

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, height: HEIGHT },
  capsule: { position: "absolute", left: 0, top: 0, height: HEIGHT, borderRadius: HEIGHT / 2, ...shadow },
  row: { position: "absolute", left: -1, top: -1, height: HEIGHT, flexDirection: "row", paddingHorizontal: INSET },
  pill: { position: "absolute", left: 0, top: (HEIGHT - PILL) / 2, height: PILL, borderRadius: PILL / 2 },
  tab: { height: HEIGHT, alignItems: "center", justifyContent: "center", gap: 2 },
  label: { fontSize: 11, fontWeight: "600" },
  slot: { position: "absolute", top: (HEIGHT - SEARCH) / 2 },
  search: { width: SEARCH, height: SEARCH, borderRadius: SEARCH / 2, alignItems: "center", justifyContent: "center", ...shadow },
});
