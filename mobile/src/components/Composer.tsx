import { Column, FilledIconButton, Icon, LoadingIndicator, OutlinedTextField, Row, Shape, Surface, Text, useMaterialColors } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, padding, size, weight } from "@expo/ui/jetpack-compose/modifiers";
import React from "react";
import { ICONS } from "../icons";

export const COMPOSER_HEIGHT = 56;

/** Pill-shaped message field with a round send button of the same height, like GetFOSS's search dock. */
export function Composer({
  value,
  placeholder,
  busy,
  hint,
  onSend,
}: {
  value: React.ComponentProps<typeof OutlinedTextField>["value"];
  placeholder: string;
  busy: boolean;
  hint?: string;
  onSend: (text?: string) => void;
}) {
  const colors = useMaterialColors();
  return (
    <Surface modifiers={[fillMaxWidth()]}>
      <Column verticalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth(), padding(16, 10, 16, 12)]}>
        <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 12 }} modifiers={[fillMaxWidth()]}>
          <OutlinedTextField
            value={value}
            shape={Shape.Pill({})}
            maxLines={4}
            keyboardOptions={{ imeAction: "send", capitalization: "sentences" }}
            keyboardActions={{ onSend: (v: string) => onSend(v) }}
            modifiers={[weight(1)]}>
            <OutlinedTextField.Placeholder>
              <Text>{placeholder}</Text>
            </OutlinedTextField.Placeholder>
          </OutlinedTextField>
          <FilledIconButton onClick={() => onSend()} modifiers={[size(COMPOSER_HEIGHT, COMPOSER_HEIGHT)]}>
            {busy ? <LoadingIndicator color={colors.onPrimary} modifiers={[size(30, 30)]} /> : <Icon source={ICONS.send} contentDescription="Send" />}
          </FilledIconButton>
        </Row>
        {hint ? (
          <Text color={colors.onSurfaceVariant} style={{ typography: "labelSmall" }} modifiers={[padding(16, 0, 0, 0)]}>
            {hint}
          </Text>
        ) : null}
      </Column>
    </Surface>
  );
}
