import {
  AlertDialog,
  AssistChip,
  Box,
  Column,
  ExtendedFloatingActionButton,
  FlowRow,
  Icon,
  LazyColumn,
  Row,
  Spacer,
  Surface,
  Text,
  TextButton,
  TopAppBar,
  useMaterialColors,
} from "@expo/ui/jetpack-compose";
import { Shapes, align, background, clip, fillMaxSize, fillMaxWidth, offset, paddingAll, size, weight, width } from "@expo/ui/jetpack-compose/modifiers";
import React, { useState } from "react";
import { Share } from "react-native";
import { track } from "../analytics";
import { WidgetCard } from "../components/WidgetCompose";
import { addToHomeScreen } from "../homeWidget";
import { ICONS } from "../icons";
import { useApp } from "../state";
import { TEMPLATES } from "../templates";
import type { StoredWidget } from "../types";
import { AppHost } from "../ui";

/** Pairs consecutive small widgets into one row; everything else gets its own row. */
function toRows(ws: StoredWidget[]): StoredWidget[][] {
  const small = (w?: StoredWidget) => !!w && (w.spec.size ?? "medium") === "small";
  const rows: StoredWidget[][] = [];
  for (let i = 0; i < ws.length; i++) {
    if (small(ws[i]) && small(ws[i + 1])) {
      rows.push([ws[i], ws[i + 1]]);
      i++;
    } else rows.push([ws[i]]);
  }
  return rows;
}

function Content() {
  const colors = useMaterialColors();
  const { widgets, addWidget, goTab, setDraft, removeWidget, togglePin, patchWidgetState, me, showToast } = useApp();
  const [sel, setSel] = useState<StoredWidget | null>(null);

  const sorted = [...widgets].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.createdAt - a.createdAt);
  const max = me?.maxWidgets ?? 6;

  const action = (label: string, icon: (typeof ICONS)[keyof typeof ICONS], run: () => void, danger = false) => (
    <TextButton key={label} onClick={() => { run(); setSel(null); }} modifiers={[fillMaxWidth()]}>
      <Icon source={icon} size={20} tint={danger ? colors.error : colors.primary} />
      <Spacer modifiers={[width(12)]} />
      <Text color={danger ? colors.error : colors.primary}>{label}</Text>
    </TextButton>
  );

  return (
    <Surface modifiers={[fillMaxSize()]}>
      <Box modifiers={[fillMaxSize()]}>
        <Column modifiers={[fillMaxSize()]}>
          <TopAppBar>
            <TopAppBar.Title>
              <Column>
                <Text style={{ typography: "headlineMedium", fontWeight: "800" }}>My widgets</Text>
                <Text color={colors.onSurfaceVariant} style={{ typography: "labelMedium" }}>{`${widgets.length} of ${max}`}</Text>
              </Column>
            </TopAppBar.Title>
          </TopAppBar>

          <LazyColumn
            modifiers={[fillMaxWidth(), weight(1)]}
            verticalArrangement={{ spacedBy: 12 }}
            contentPadding={{ start: 16, end: 16, top: 8, bottom: 120 }}>
            {sorted.length === 0 ? (
              <Column horizontalAlignment="center" verticalArrangement={{ spacedBy: 12 }} modifiers={[fillMaxWidth(), paddingAll(24)]}>
                <Box contentAlignment="center" modifiers={[size(140, 140), clip(Shapes.Material.Cookie12Sided), background(colors.primaryContainer)]}>
                  <Icon source={ICONS.widgets} size={64} tint={colors.onPrimaryContainer} />
                </Box>
                <Text color={colors.onSurface} style={{ typography: "headlineMedium", fontWeight: "800", textAlign: "center" }}>
                  Make your first widget
                </Text>
                <Text color={colors.onSurfaceVariant} style={{ typography: "bodyLarge", textAlign: "center" }}>
                  Describe one with AI, or start from a free template.
                </Text>
              </Column>
            ) : (
              toRows(sorted).map((row) => (
                <Row key={row[0].id} horizontalArrangement={{ spacedBy: 12 }} modifiers={[fillMaxWidth()]}>
                  {row.map((w) => (
                    <WidgetCard
                      key={w.id}
                      widget={w}
                      modifiers={[weight(1)]}
                      onChange={(fn) => patchWidgetState(w.id, fn)}
                      onLongClick={() => setSel(w)}
                    />
                  ))}
                  {row.length === 1 && (row[0].spec.size ?? "medium") === "small" ? <Spacer modifiers={[weight(1)]} /> : null}
                </Row>
              ))
            )}

            <Text color={colors.onSurface} style={{ typography: "titleLarge", fontWeight: "700" }} modifiers={[paddingAll(0)]}>
              Free templates
            </Text>
            <FlowRow horizontalArrangement={{ spacedBy: 8 }} verticalArrangement={{ spacedBy: 8 }}>
              {TEMPLATES.map((t) => (
                <AssistChip
                  key={t.id}
                  onClick={() => {
                    track("template_used", { id: t.id });
                    addWidget(t.spec, t.name);
                  }}>
                  <AssistChip.Label>
                    <Text>{`${t.emoji} ${t.name}`}</Text>
                  </AssistChip.Label>
                </AssistChip>
              ))}
            </FlowRow>
            {sorted.length > 0 ? (
              <Text color={colors.onSurfaceVariant} style={{ typography: "bodySmall" }}>
                Tip: press and hold a widget to edit, pin, share or delete it.
              </Text>
            ) : null}
          </LazyColumn>
        </Column>

        {sel ? (
          <AlertDialog onDismissRequest={() => setSel(null)}>
            <AlertDialog.Icon>
              <Icon source={ICONS.widgets} />
            </AlertDialog.Icon>
            <AlertDialog.Title>
              <Text>{sel.spec.title}</Text>
            </AlertDialog.Title>
            <AlertDialog.Text>
              <Column>
                {action("Add to home screen", ICONS.home, () => {
                  void addToHomeScreen(sel).then((r) =>
                    showToast(r === "requested" ? "Confirm in your launcher to place it" : "Home-screen widgets need the installed app, not Expo Go"),
                  );
                })}
                {action("Edit with AI", ICONS.edit, () => {
                  setDraft({ editId: sel.id, spec: sel.spec });
                  goTab(1);
                })}
                {action(sel.pinned ? "Unpin" : "Pin to top", ICONS.keep, () => togglePin(sel.id))}
                {action("Share widget", ICONS.share, () => void Share.share({ title: sel.spec.title, message: JSON.stringify(sel.spec, null, 2) }))}
                {action("Delete", ICONS.delete, () => removeWidget(sel.id), true)}
              </Column>
            </AlertDialog.Text>
            <AlertDialog.ConfirmButton>
              <TextButton onClick={() => setSel(null)}>
                <Text>Done</Text>
              </TextButton>
            </AlertDialog.ConfirmButton>
          </AlertDialog>
        ) : null}
      </Box>
    </Surface>
  );
}

export default function Home() {
  return (
    <AppHost style={{ flex: 1 }}>
      <Content />
    </AppHost>
  );
}
