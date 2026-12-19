import { Box, Card, Column, Row, SegmentedButton, SingleChoiceSegmentedButtonRow, Text, useMaterialColors } from "@expo/ui/jetpack-compose";
import { align, background, clickable, clip, fillMaxWidth, paddingAll, size, Shapes } from "@expo/ui/jetpack-compose/modifiers";
import React from "react";
import { ACCENT_IDS, ACCENT_SWATCH, THEME_MODES } from "../../look";
import { useApp } from "../../state";
import { Page, SectionTitle } from "./kit";

export default function Appearance({ onBack }: { onBack: () => void }) {
  const colors = useMaterialColors();
  const { themeMode, setThemeMode, accent, setAccent } = useApp();

  return (
    <Page title="Appearance" onBack={onBack}>
      {/* Live preview: re-themes the moment you pick something below. */}
      <Card border={{ width: 1, color: colors.outlineVariant }} modifiers={[fillMaxWidth()]} colors={{ containerColor: colors.primaryContainer, contentColor: colors.onPrimaryContainer }}>
        <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxWidth(), paddingAll(20)]}>
          <Text color={colors.onPrimaryContainer} style={{ typography: "labelLarge" }}>
            Preview
          </Text>
          <Text color={colors.onPrimaryContainer} style={{ typography: "headlineMedium", fontWeight: "700" }}>
            Paper and ink
          </Text>
        </Column>
      </Card>

      <SectionTitle>Theme</SectionTitle>
      <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
        {THEME_MODES.map((m) => (
          <SegmentedButton key={m.v} selected={themeMode === m.v} onClick={() => setThemeMode(m.v)}>
            <SegmentedButton.Label>
              <Text>{m.label}</Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>

      <SectionTitle>Accent</SectionTitle>
      <Row horizontalArrangement={{ spacedBy: 10 }} modifiers={[fillMaxWidth()]}>
        {ACCENT_IDS.map((id) => (
          <Box key={id} modifiers={[size(40, 40), clip(Shapes.Circle), background(accent === id ? colors.onSurface : colors.outlineVariant), clickable(() => setAccent(id))]}>
            <Box modifiers={[align("center"), size(accent === id ? 28 : 34, accent === id ? 28 : 34), clip(Shapes.Circle), background(ACCENT_SWATCH[id])]} />
          </Box>
        ))}
      </Row>
    </Page>
  );
}
