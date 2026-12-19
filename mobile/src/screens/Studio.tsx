import { Icon, IconButton, Row, SegmentedButton, SingleChoiceSegmentedButtonRow, Surface, Text } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, padding, weight } from "@expo/ui/jetpack-compose/modifiers";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { ICONS } from "../icons";
import { useApp } from "../state";
import { AppHost } from "../ui";
import Chat from "./Chat";
import Create from "./Create";

type Mode = "build" | "chat";
const MODES: { v: Mode; label: string }[] = [
  { v: "build", label: "Build" },
  { v: "chat", label: "Chat" },
];

/** One place for both: build a widget, or just talk to the assistant. Reached from the round Create button. */
export default function Studio() {
  const { draft, chat, setChat } = useApp();
  const [mode, setMode] = useState<Mode>("build");

  // "Make a widget" in the chat, or "Edit with AI" on a widget, hands over a draft: jump to Build.
  useEffect(() => {
    if (draft) setMode("build");
  }, [draft]);

  return (
    <View style={{ flex: 1 }}>
      <AppHost matchContents={{ vertical: true }} style={{ width: "100%" }}>
        <Surface modifiers={[fillMaxWidth()]}>
          <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth(), padding(16, 12, 16, 8)]}>
            <SingleChoiceSegmentedButtonRow modifiers={[weight(1)]}>
              {MODES.map((m) => (
                <SegmentedButton key={m.v} selected={mode === m.v} onClick={() => setMode(m.v)}>
                  <SegmentedButton.Label>
                    <Text>{m.label}</Text>
                  </SegmentedButton.Label>
                </SegmentedButton>
              ))}
            </SingleChoiceSegmentedButtonRow>
            {mode === "chat" && chat.length > 0 ? (
              <IconButton onClick={() => setChat([])}>
                <Icon source={ICONS.deleteSweep} contentDescription="Clear chat" />
              </IconButton>
            ) : null}
          </Row>
        </Surface>
      </AppHost>
      {/* both stay mounted so a half-written prompt or chat survives switching */}
      <View style={{ flex: 1, display: mode === "build" ? "flex" : "none" }}>
        <Create />
      </View>
      <View style={{ flex: 1, display: mode === "chat" ? "flex" : "none" }}>
        <Chat />
      </View>
    </View>
  );
}
