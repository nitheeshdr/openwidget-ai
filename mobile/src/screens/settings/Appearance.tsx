import { Card, Column, FilterChip, FlowRow, Icon, SegmentedButton, SingleChoiceSegmentedButtonRow, Text, useMaterialColors } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, paddingAll } from "@expo/ui/jetpack-compose/modifiers";
import React from "react";
import { ICONS } from "../../icons";
import { useApp, type ContrastId, type ThemeMode } from "../../state";
import { PALETTES } from "../../ui";
import { Page, SectionTitle } from "./kit";

const MODES: { v: ThemeMode; label: string }[] = [
  { v: "system", label: "Auto" },
  { v: "light", label: "Light" },
  { v: "dark", label: "Dark" },
];
const CONTRASTS: { v: ContrastId; label: string }[] = [
  { v: "standard", label: "Standard" },
  { v: "medium", label: "Medium" },
  { v: "high", label: "High" },
];

export default function Appearance({ onBack }: { onBack: () => void }) {
  const colors = useMaterialColors();
  const { themeMode, setThemeMode, palette, setPalette, contrast, setContrast } = useApp();

  return (
    <Page title="Appearance" onBack={onBack}>
      {/* Live preview: these roles re-theme the moment you pick something below. */}
      <Card modifiers={[fillMaxWidth()]} colors={{ containerColor: colors.primaryContainer, contentColor: colors.onPrimaryContainer }}>
        <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxWidth(), paddingAll(20)]}>
          <Text color={colors.onPrimaryContainer} style={{ typography: "labelLarge" }}>
            Preview
          </Text>
          <Text color={colors.onPrimaryContainer} style={{ typography: "headlineMedium", fontWeight: "800" }}>
            Material 3 Expressive
          </Text>
          <Text color={colors.onPrimaryContainer} style={{ typography: "bodyMedium" }}>
            {palette === "dynamic" ? "Colors follow your wallpaper (Android 12+)." : "A full tonal palette is generated from the color you pick."}
          </Text>
        </Column>
      </Card>

      <SectionTitle>Theme</SectionTitle>
      <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
        {MODES.map((m) => (
          <SegmentedButton key={m.v} selected={themeMode === m.v} onClick={() => setThemeMode(m.v)}>
            <SegmentedButton.Label>
              <Text>{m.label}</Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>

      <SectionTitle>Color</SectionTitle>
      <FlowRow horizontalArrangement={{ spacedBy: 8 }} verticalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth()]}>
        {PALETTES.map((p) => (
          <FilterChip key={p.id} selected={palette === p.id} onClick={() => setPalette(p.id)}>
            <FilterChip.Label>
              <Text>{p.label}</Text>
            </FilterChip.Label>
            {palette === p.id ? (
              <FilterChip.LeadingIcon>
                <Icon source={ICONS.check} size={18} />
              </FilterChip.LeadingIcon>
            ) : null}
          </FilterChip>
        ))}
      </FlowRow>

      <SectionTitle>Contrast</SectionTitle>
      <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
        {CONTRASTS.map((c) => (
          <SegmentedButton key={c.v} selected={contrast === c.v} onClick={() => setContrast(c.v)}>
            <SegmentedButton.Label>
              <Text>{c.label}</Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </Page>
  );
}
