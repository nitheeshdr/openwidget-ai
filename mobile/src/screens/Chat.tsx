import {
  AssistChip,
  Box,
  Column,
  FilledIconButton,
  FlowRow,
  Icon,
  IconButton,
  OutlinedTextField,
  Row,
  Surface,
  Text,
  TopAppBar,
  useMaterialColors,
  useNativeState,
} from "@expo/ui/jetpack-compose";
import { Shapes, background, clip, fillMaxWidth, paddingAll, size, weight } from "@expo/ui/jetpack-compose/modifiers";
import React, { useEffect, useRef, useState } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import { api } from "../api";
import { track } from "../analytics";
import { Markdown } from "../components/Markdown";
import { ICONS } from "../icons";
import { useApp } from "../state";
import { uid, type ChatMsg, type Credits } from "../types";
import { Composer } from "../components/Composer";
import { AppHost } from "../ui";

const STARTERS = ["Give me widget ideas for studying", "What can I build here?", "Help me track a daily habit"];

function Bubble({ m, onMakeWidget }: { m: ChatMsg; onMakeWidget?: () => void }) {
  const colors = useMaterialColors();
  const mine = m.role === "user";
  return (
    <Column horizontalAlignment={mine ? "end" : "start"} verticalArrangement={{ spacedBy: 4 }}>
      <Surface
        color={mine ? colors.primary : colors.surfaceContainerHigh}
        contentColor={mine ? colors.onPrimary : colors.onSurface}
        modifiers={[
          clip(Shapes.RoundedCorner({ topStart: 24, topEnd: 24, bottomStart: mine ? 24 : 6, bottomEnd: mine ? 6 : 24 })),
        ]}>
        {mine ? (
          <Text color={colors.onPrimary} modifiers={[paddingAll(14)]}>
            {m.content}
          </Text>
        ) : (
          <Column modifiers={[paddingAll(14)]}>
            <Markdown text={m.content} color={colors.onSurface} codeColor={colors.onSecondaryContainer} codeBg={colors.secondaryContainer} />
          </Column>
        )}
      </Surface>
      {!mine && onMakeWidget ? (
        <AssistChip onClick={onMakeWidget}>
          <AssistChip.Label>
            <Text>Make a widget</Text>
          </AssistChip.Label>
          <AssistChip.LeadingIcon>
            <Icon source={ICONS.flare} size={18} />
          </AssistChip.LeadingIcon>
        </AssistChip>
      ) : null}
    </Column>
  );
}

function Empty({ onPick }: { onPick: (s: string) => void }) {
  const colors = useMaterialColors();
  return (
    <Column horizontalAlignment="center" verticalArrangement={{ spacedBy: 12 }} modifiers={[fillMaxWidth(), paddingAll(24)]}>
      <Box contentAlignment="center" modifiers={[size(120, 120), clip(Shapes.Material.Clover4Leaf), background(colors.secondaryContainer)]}>
        <Icon source={ICONS.chat} size={56} tint={colors.onSecondaryContainer} />
      </Box>
      <Text color={colors.onSurface} style={{ typography: "headlineSmall", fontWeight: "700" }}>
        Ask me anything
      </Text>
      <FlowRow horizontalArrangement={{ spacedBy: 8 }} verticalArrangement={{ spacedBy: 8 }}>
        {STARTERS.map((s) => (
          <AssistChip key={s} onClick={() => onPick(s)}>
            <AssistChip.Label>
              <Text>{s}</Text>
            </AssistChip.Label>
          </AssistChip>
        ))}
      </FlowRow>
    </Column>
  );
}

function BusyNote({ text }: { text: string }) {
  const colors = useMaterialColors();
  return <Text color={colors.onSurfaceVariant} style={{ typography: "bodyMedium" }}>{text}</Text>;
}

export default function Chat() {
  const { chat, setChat, saveHistory, byok, setCredits, handleError, setDraft, goTab } = useApp();
  const text = useNativeState("");
  const [busy, setBusy] = useState(false);
  const scroller = useRef<ScrollViewInstance>(null);

  // Every conversation is kept in History. Its id is the id of its first message, so it stays the same across restarts.
  useEffect(() => {
    if (!chat.length) return;
    const first = chat.find((m) => m.role === "user");
    saveHistory({ id: chat[0].id, kind: "chat", title: (first?.content ?? "Chat").replace(/\s+/g, " ").slice(0, 60), ts: Date.now(), data: chat });
  }, [chat, saveHistory]);

  const send = async (content: string) => {
    const t = content.trim();
    if (!t || busy) return;
    const history: ChatMsg[] = [...chat, { id: uid(), role: "user", content: t }];
    setChat(history);
    text.value = "";
    setBusy(true);
    try {
      const r = await api<{ reply: string; credits: Credits }>("/api/chat", {
        body: { messages: history.slice(-20).map(({ role, content: c }) => ({ role, content: c })) },
        byok,
      });
      setChat((c) => [...c, { id: uid(), role: "assistant", content: r.reply }]);
      setCredits(r.credits);
      track("chat_sent", { byok: !!byok });
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>

      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled">
        {chat.length === 0 ? (
          <AppHost matchContents={{ vertical: true }} style={{ width: "100%" }}>
            <Empty onPick={(s) => void send(s)} />
          </AppHost>
        ) : null}
        {chat.map((m, i) => (
          <View key={m.id} style={{ alignItems: m.role === "user" ? "flex-end" : "flex-start" }}>
            <AppHost fitContents style={{ maxWidth: "88%" }}>
              <Bubble
                m={m}
                onMakeWidget={() => {
                  const lastUser = chat.slice(0, i).reverse().find((x) => x.role === "user");
                  setDraft({ prompt: lastUser?.content ?? m.content.slice(0, 200) });
                  goTab(1);
                }}
              />
            </AppHost>
          </View>
        ))}
        {busy ? (
          <AppHost matchContents>
            <BusyNote text="Thinking…" />
          </AppHost>
        ) : null}
      </ScrollView>

      <AppHost matchContents={{ vertical: true }} ignoreSafeAreaKeyboardInsets style={{ width: "100%" }}>
        <Composer value={text} placeholder="Message" busy={busy} onSend={(v) => void send(v ?? text.value)} />
      </AppHost>
    </View>
  );
}
