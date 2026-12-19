import { Box, Button, Column, Icon, Row, Surface, Text, TextButton, useMaterialColors } from "@expo/ui/jetpack-compose";
import { Shapes, background, clip, fillMaxSize, fillMaxWidth, height, paddingAll, size, weight } from "@expo/ui/jetpack-compose/modifiers";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ICONS } from "../icons";
import { track } from "../analytics";
import { Logo } from "../components/Logo";
import { useApp } from "../state";
import { AppHost } from "../ui";

// Each slide gets its own stock Material 3 Expressive shape for the hero.
const SLIDES = [
  { icon: ICONS.flare, title: "Build your\nown widgets.", body: "Describe what you want — a water tracker, a countdown, a daily quote — and OpenWidget AI builds it for you.", shape: Shapes.Material.Cookie12Sided, tone: "primary" },
  { icon: ICONS.chat, title: "Your AI\nsidekick.", body: "Chat about ideas, then turn any answer into a widget with one tap.", shape: Shapes.Material.Clover4Leaf, tone: "primary" },
  { icon: ICONS.lock, title: "No account.\nNo catch.", body: "Start instantly with free monthly credits, or bring your own API key for unlimited use. Your widgets stay on your device.", shape: Shapes.Material.SoftBurst, tone: "primary" },
] as const;

function Slide({ i, onNext, onSkip }: { i: number; onNext: () => void; onSkip: () => void }) {
  const colors = useMaterialColors();
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;
  return (
    <Surface modifiers={[fillMaxSize()]}>
      <Column horizontalAlignment="center" modifiers={[fillMaxSize(), paddingAll(24)]}>
        <Row horizontalArrangement="end" modifiers={[fillMaxWidth(), height(48)]}>
          {!last ? (
            <TextButton onClick={onSkip}>
              <Text>Skip</Text>
            </TextButton>
          ) : null}
        </Row>

        <Box contentAlignment="center" modifiers={[size(260, 260), clip(slide.shape), background(colors[slide.tone])]}>
          <Icon source={slide.icon} size={112} tint={colors.onPrimary} />
        </Box>

        <Column verticalArrangement="center" modifiers={[weight(1), fillMaxWidth()]}>
          <Text color={colors.onSurface} style={{ typography: "displaySmall", fontWeight: "800" }}>
            {slide.title}
          </Text>
          <Text color={colors.onSurfaceVariant} style={{ typography: "bodyLarge" }} modifiers={[paddingAll(0)]}>
            {slide.body}
          </Text>
        </Column>

        <Row horizontalArrangement={{ spacedBy: 10 }} modifiers={[paddingAll(16)]}>
          {SLIDES.map((_, d) => (
            <Box
              key={d}
              modifiers={[size(10, 10), clip(Shapes.Circle), background(d === i ? colors.primary : colors.outlineVariant)]}
            />
          ))}
        </Row>

        <Button onClick={onNext} modifiers={[fillMaxWidth(), height(60)]}>
          <Text style={{ fontSize: 18, fontWeight: "700" }}>{last ? "Get started" : "Next"}</Text>
        </Button>
      </Column>
    </Surface>
  );
}

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { finishOnboarding } = useApp();
  const [i, setI] = useState(0);

  useEffect(() => {
    track("onboarding_step", { step: i + 1 });
  }, [i]);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <View style={{ paddingHorizontal: 24, paddingTop: 12 }}>
        <Logo size={34} />
      </View>
      <AppHost style={{ flex: 1 }}>
        <Slide i={i} onNext={() => (i === SLIDES.length - 1 ? void finishOnboarding() : setI(i + 1))} onSkip={() => void finishOnboarding()} />
      </AppHost>
    </View>
  );
}
