import { Icon, IconButton, Row, SegmentedButton, SingleChoiceSegmentedButtonRow, Surface, Text } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, padding, weight } from "@expo/ui/jetpack-compose/modifiers";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { HistorySheet } from "../components/HistorySheet";
import { ICONS } from "../icons";
import type { ChatMsg, HistoryItem } from "../types";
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
  const { draft, setDraft, chat, setChat, history, saveHistory, deleteHistory, clearHistory, showToast } = useApp();
  const [mode, setMode] = useState<Mode>("build");
  const [open, setOpen] = useState(false);
  const items = history.filter((h) => h.kind === (mode === "chat" ? "chat" : "build")).sort((a, b) => b.ts - a.ts);

  const reopen = (h: HistoryItem) => {
    setOpen(false);
    if (h.kind === "chat") setChat(h.data as ChatMsg[]);
    else {
      const d = h.data as { thread: unknown[]; editId: string | null };
      setDraft({ restore: { id: h.id, thread: d.thread, editId: d.editId } });
    }
  };
  const remove = (h: HistoryItem) => {
    deleteHistory(h.id);
    if (h.kind === "chat" && chat[0]?.id === h.id) setChat([]);
    showToast(`Deleted "${h.title.slice(0, 24)}"`, { label: "Undo", run: () => saveHistory(h) });
  };
  const clearAll = () => {
    const gone = items;
    clearHistory(mode === "chat" ? "chat" : "build");
    if (mode === "chat") setChat([]);
    showToast(`Deleted ${gone.length} ${gone.length === 1 ? "item" : "items"}`, { label: "Undo", run: () => gone.forEach(saveHistory) });
  };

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
                <Icon source={ICONS.editSquare} contentDescription="New chat" />
              </IconButton>
            ) : null}
            <IconButton onClick={() => setOpen(true)}>
              <Icon source={ICONS.history} contentDescription="History" />
            </IconButton>
          </Row>
        </Surface>
        {open ? (
          <HistorySheet
            title={mode === "chat" ? "Chat history" : "Build history"}
            items={items}
            activeId={mode === "chat" ? (chat[0]?.id ?? null) : null}
            onOpen={reopen}
            onDelete={remove}
            onClear={clearAll}
            onClose={() => setOpen(false)}
          />
        ) : null}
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
