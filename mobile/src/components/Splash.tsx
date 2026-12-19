import { ContainedLoadingIndicator } from "@expo/ui/jetpack-compose";
import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { LOGO_PATHS } from "./logoPaths";
import { BRAND, WORDMARK } from "../theme";
import { AppHost, SEED } from "../ui";

const SHAPES = ["tl", "tr", "bl", "br"] as const;
const MIN_MS = 1900;

/**
 * Animated Material 3 Expressive splash: four stock shapes spring out of the centre
 * (scale + quarter-turn, staggered), the wordmark rises in, and the stock morphing
 * LoadingIndicator runs until the app is ready. Fades out via onDone.
 */
export function Splash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const springs = useRef(SHAPES.map(() => new Animated.Value(0))).current;
  const word = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const minElapsed = useRef(false);
  const [tick, setTick] = React.useState(false);

  useEffect(() => {
    Animated.stagger(
      110,
      springs.map((v) => Animated.spring(v, { toValue: 1, damping: 9, stiffness: 120, mass: 0.9, useNativeDriver: true })),
    ).start();
    Animated.timing(word, { toValue: 1, duration: 600, delay: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const t = setTimeout(() => {
      minElapsed.current = true;
      setTick(true);
    }, MIN_MS);
    return () => clearTimeout(t);
  }, [springs, word]);

  useEffect(() => {
    if (!ready || !tick) return;
    Animated.timing(fade, { toValue: 0, duration: 320, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => onDone());
  }, [ready, tick, fade, onDone]);

  return (
    <Animated.View style={[styles.root, { opacity: fade }]} pointerEvents="auto">
      <View style={styles.mark}>
        {SHAPES.map((k, i) => (
          <Animated.View
            key={k}
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: springs[i].interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 1] }),
                transform: [
                  { scale: springs[i] },
                  { rotate: springs[i].interpolate({ inputRange: [0, 1], outputRange: ["-90deg", "0deg"] }) },
                ],
              },
            ]}>
            <Svg width="100%" height="100%" viewBox="0 0 200 200">
              <Path d={LOGO_PATHS[k]} fill={BRAND} />
            </Svg>
          </Animated.View>
        ))}
      </View>
      <Animated.Text
        style={[
          styles.word,
          { opacity: word, transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] },
        ]}>
        OpenWidget AI
      </Animated.Text>
      <Animated.Text style={[styles.tag, { opacity: word }]}>Build Your Own Widgets</Animated.Text>
      <View style={styles.loader}>
        <AppHost seedColor={SEED} colorScheme="light" matchContents>
          <ContainedLoadingIndicator />
        </AppHost>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", zIndex: 100 },
  mark: { width: 168, height: 168 },
  word: { marginTop: 28, color: WORDMARK.light, fontSize: 34, fontWeight: "700", letterSpacing: -0.5 },
  tag: { marginTop: 6, color: "#6B6B6B", fontSize: 16 },
  loader: { position: "absolute", bottom: 72 },
});
