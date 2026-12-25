import {
  AssistChip,
  Box,
  Column,
  FilledIconButton,
  FilledTonalButton,
  FlowRow,
  Icon,
  OutlinedTextField,
  Row,
  Spacer,
  Surface,
  Text,
  TextButton,
  useMaterialColors,
  useNativeState,
} from "@expo/ui/jetpack-compose";
import { Shapes, background, clip, fillMaxWidth, height, paddingAll, size, weight, width } from "@expo/ui/jetpack-compose/modifiers";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import { NativeSlot, useNativeSlot, type NativeSlotState } from "../ads/NativeSlot";
import { api } from "../api";
import { track } from "../analytics";
import { WidgetCard } from "../components/WidgetCompose";
import { ICONS } from "../icons";
import { useApp } from "../state";
import { PROMPT_IDEAS, TEMPLATES } from "../templates";
import { uid, type Credits, type StoredWidget, type WidgetSpec } from "../types";
import { Composer } from "../components/Composer";
import { AppHost } from "../ui";

type Turn = { id: string; role: "user"; text: string } | { id: string; role: "assistant"; spec: WidgetSpec };

const asWidget = (spec: WidgetSpec): StoredWidget => ({ id: "preview", spec, prompt: "", createdAt: 0, state: { counters: {}, checks: {} } });

function UserBubble({ text }: { text: string }) {
  const colors = useMaterialColors();
  return (
    <Surface
      color={colors.primaryContainer}
      contentColor={colors.onPrimaryContainer}
      modifiers={[clip(Shapes.RoundedCorner({ topStart: 24, topEnd: 24, bottomStart: 24, bottomEnd: 6 }))]}>
      <Text color={colors.onPrimaryContainer} modifiers={[paddingAll(14)]}>
        {text}
      </Text>
    </Surface>
  );
}

function AssistantTurn({ spec, editing, last, onAdd }: { spec: WidgetSpec; editing: boolean; last: boolean; onAdd: () => void }) {
  const colors = useMaterialColors();
  return (
    <Column verticalArrangement={{ spacedBy: 10 }} modifiers={[fillMaxWidth()]}>
      <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 10 }}>
        <Box contentAlignment="center" modifiers={[size(32, 32), clip(Shapes.Material.Cookie9Sided), background(colors.primary)]}>
          <Icon source={ICONS.flare} size={18} tint={colors.onPrimary} />
        </Box>
        <Text color={colors.onSurfaceVariant} style={{ typography: "labelLarge", fontWeight: "600" }}>
          OpenWidget AI
        </Text>
      </Row>
      <WidgetCard widget={asWidget(spec)} modifiers={[fillMaxWidth()]} />
      {last ? (
        <Column verticalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth()]}>
          <FilledTonalButton onClick={onAdd} modifiers={[fillMaxWidth(), height(48)]}>
            <Icon source={ICONS.checkCircle} size={20} />
            <Spacer modifiers={[width(8)]} />
            <Text>{editing ? "Save changes" : "Add to my screen"}</Text>
          </FilledTonalButton>
          <Text color={colors.onSurfaceVariant} style={{ typography: "bodySmall" }}>
            Want it different? Just tell me below: bigger, a new color, add a progress bar…
          </Text>
        </Column>
      ) : null}
    </Column>
  );
}

function Welcome({ ad, onIdea, onTemplate }: { ad: NativeSlotState; onIdea: (p: string) => void; onTemplate: (id: string) => void }) {
  const colors = useMaterialColors();
  return (
    <Column horizontalAlignment="center" verticalArrangement={{ spacedBy: 14 }} modifiers={[fillMaxWidth()]}>
      <Spacer modifiers={[height(12)]} />
      <Box contentAlignment="center" modifiers={[size(96, 96), clip(Shapes.Material.Cookie9Sided), background(colors.primary)]}>
        <Icon source={ICONS.flare} size={48} tint={colors.onPrimary} />
      </Box>
      <Text color={colors.onSurface} style={{ typography: "headlineSmall", fontWeight: "700", textAlign: "center" }}>
        What should we build?
      </Text>
      <Text color={colors.onSurfaceVariant} style={{ typography: "bodyMedium", textAlign: "center" }}>
        Describe a widget and I'll make it. Then ask for changes until it's right.
      </Text>
      <Spacer modifiers={[height(6)]} />
      <Column verticalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth()]}>
        <Text color={colors.onSurfaceVariant} style={{ typography: "labelLarge" }}>Ideas</Text>
        <FlowRow horizontalArrangement={{ spacedBy: 8 }} verticalArrangement={{ spacedBy: 0 }}>
          {PROMPT_IDEAS.map((p) => (
            <AssistChip key={p} onClick={() => onIdea(p)}>
              <AssistChip.Label>
                <Text>{p}</Text>
              </AssistChip.Label>
            </AssistChip>
          ))}
        </FlowRow>
        <Spacer modifiers={[height(4)]} />
        <Text color={colors.onSurfaceVariant} style={{ typography: "labelLarge" }}>Free templates · no credits</Text>
        <FlowRow horizontalArrangement={{ spacedBy: 8 }} verticalArrangement={{ spacedBy: 0 }}>
          {TEMPLATES.map((t) => (
            <AssistChip key={t.id} onClick={() => onTemplate(t.id)}>
              <AssistChip.Label>
                <Text>{t.name}</Text>
              </AssistChip.Label>
            </AssistChip>
          ))}
        </FlowRow>
      </Column>
      <NativeSlot state={ad} />
    </Column>
  );
}

function BusyNote({ text }: { text: string }) {
  const colors = useMaterialColors();
  return <Text color={colors.onSurfaceVariant} style={{ typography: "bodyMedium" }}>{text}</Text>;
}

export default function Create() {
  const { draft, setDraft, history, saveHistory, byok, me, setCredits, addWidget, updateWidget, goTab, tab, handleError, showToast } = useApp();
  const prompt = useNativeState("");
  const [thread, setThread] = useState<Turn[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const scroller = useRef<ScrollViewInstance>(null);

  // At the end of the start page only, never inside a build.
  const nativeAd = useNativeSlot(tab === 1 && thread.length === 0 && !editId);

  const latest = [...thread].reverse().find((t): t is Extract<Turn, { role: "assistant" }> => t.role === "assistant");
  const lastId = thread[thread.length - 1]?.id;
  const cost = me?.pricing.costs.widget ?? 3;

  // Picked up from "Edit with AI" (Home) or "Make a widget" (Chat).
  useEffect(() => {
    if (!draft) return;
    if (draft.restore) {
      setThread(draft.restore.thread as Turn[]);
      setEditId(draft.restore.editId);
      prompt.value = "";
      setDraft(null);
      return;
    }
    if (draft.prompt !== undefined) prompt.value = draft.prompt;
    setThread(draft.spec ? [{ id: uid(), role: "assistant", spec: draft.spec }] : []);
    setEditId(draft.editId ?? null);
    setDraft(null);
  }, [draft, setDraft, prompt]);

  // Every build is kept in History (id = id of its first turn).
  const savedId = useRef<string | null>(null);
  useEffect(() => {
    if (!thread.length) {
      savedId.current = null;
      return;
    }
    const first = thread.find((t): t is Extract<Turn, { role: "user" }> => t.role === "user");
    const title = first?.text ?? (thread.find((t): t is Extract<Turn, { role: "assistant" }> => t.role === "assistant")?.spec.title ?? "Widget");
    savedId.current = thread[0].id;
    saveHistory({ id: thread[0].id, kind: "build", title: title.replace(/\s+/g, " ").slice(0, 60), ts: Date.now(), data: { thread, editId } });
  }, [thread, editId, saveHistory]);
  // Deleted from History while open: clear the screen so it isn't saved again.
  useEffect(() => {
    if (savedId.current && !history.some((h) => h.id === savedId.current)) {
      savedId.current = null;
      setThread([]);
      setEditId(null);
    }
  }, [history]);

  const send = async () => {
    const text = prompt.value.trim();
    if (text.length < 3) return showToast("Describe your widget in a few words");
    if (busy) return;
    setThread((t) => [...t, { id: uid(), role: "user", text }]);
    prompt.value = "";
    setBusy(true);
    try {
      const r = await api<{ widget: WidgetSpec; credits: Credits }>("/api/widgets/generate", {
        body: { prompt: text, existing: latest?.spec },
        byok,
      });
      setThread((t) => [...t, { id: uid(), role: "assistant", spec: r.widget }]);
      setCredits(r.credits);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      track("widget_generated", { refine: !!latest, byok: !!byok });
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(false);
    }
  };

  const useTemplate = (id: string) => {
    const t = TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    track("template_preview", { id });
    setThread([
      { id: uid(), role: "user", text: `${t.name} template` },
      { id: uid(), role: "assistant", spec: t.spec },
    ]);
  };

  const save = () => {
    if (!latest) return;
    if (editId) {
      updateWidget(editId, latest.spec);
      showToast("Widget updated");
    } else if (!addWidget(latest.spec, "")) return;
    reset();
    goTab(0);
  };

  const reset = () => {
    setThread([]);
    setEditId(null);
    prompt.value = "";
  };

  const hint = byok ? "Using your own API key · no credits used" : `Each widget costs ${cost} credits · ${me?.credits.total ?? "…"} left`;

  return (
    <View style={{ flex: 1 }}>
      {thread.length > 0 || editId ? (
        <AppHost matchContents={{ vertical: true }} style={{ width: "100%" }}>
          <Surface modifiers={[fillMaxWidth()]}>
            <Row verticalAlignment="center" horizontalArrangement="spaceBetween" modifiers={[fillMaxWidth(), paddingAll(8)]}>
              <Text style={{ typography: "titleMedium", fontWeight: "700" }} modifiers={[paddingAll(8)]}>
                {editId ? "Editing widget" : "New widget"}
              </Text>
              <TextButton onClick={reset}>
                <Text>Start over</Text>
              </TextButton>
            </Row>
          </Surface>
        </AppHost>
      ) : null}

      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 18, flexGrow: 1 }}
        onContentSizeChange={() => thread.length && scroller.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled">
        {thread.length === 0 ? (
          <AppHost matchContents={{ vertical: true }} style={{ width: "100%" }}>
            <Welcome ad={nativeAd} onIdea={(p) => (prompt.value = p)} onTemplate={useTemplate} />
          </AppHost>
        ) : null}

        {thread.map((t) =>
          t.role === "user" ? (
            <View key={t.id} style={{ alignItems: "flex-end" }}>
              <AppHost fitContents style={{ maxWidth: "86%" }}>
                <UserBubble text={t.text} />
              </AppHost>
            </View>
          ) : (
            <AppHost key={t.id} matchContents={{ vertical: true }} style={{ width: "100%" }}>
              <AssistantTurn spec={t.spec} editing={!!editId} last={t.id === lastId && !busy} onAdd={save} />
            </AppHost>
          ),
        )}

        {busy ? (
          <AppHost matchContents>
            <BusyNote text="Building your widget…" />
          </AppHost>
        ) : null}
      </ScrollView>

      <AppHost matchContents={{ vertical: true }} ignoreSafeAreaKeyboardInsets style={{ width: "100%" }}>
        <Composer value={prompt} placeholder="Describe your widget…" busy={busy} hint={hint} onSend={() => void send()} />
      </AppHost>
    </View>
  );
}
