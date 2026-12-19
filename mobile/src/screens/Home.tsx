import {
  Box,
  Column,
  ExtendedFloatingActionButton,
  FilterChip,
  Icon,
  LazyColumn,
  LazyRow,
  LinearWavyProgressIndicator,
  ModalBottomSheet,
  Row,
  Spacer,
  Surface,
  Text,
  TextButton,
  TopAppBar,
  useMaterialColors,
} from "@expo/ui/jetpack-compose";
import { Shapes, align, background, clickable, clip, fillMaxSize, fillMaxWidth, padding, paddingAll, size, weight, width } from "@expo/ui/jetpack-compose/modifiers";
import React, { useEffect, useState } from "react";
import { BackHandler, Share } from "react-native";
import { track } from "../analytics";
import { WidgetCard } from "../components/WidgetCompose";
import { addToHomeScreen } from "../homeWidget";
import { ICONS } from "../icons";
import { useApp } from "../state";
import { TEMPLATES } from "../templates";
import type { StoredWidget } from "../types";
import { AppHost } from "../ui";
import Templates from "./Templates";

type Filter = "all" | "pinned" | "small" | "medium" | "large";
const FILTERS: { v: Filter; label: string }[] = [
  { v: "all", label: "All" },
  { v: "pinned", label: "Pinned" },
  { v: "small", label: "Small" },
  { v: "medium", label: "Medium" },
  { v: "large", label: "Large" },
];
const sizeOf = (w: StoredWidget) => w.spec.size ?? "medium";

/** Pairs consecutive small widgets into one row; everything else gets its own row. */
function toRows(ws: StoredWidget[]): StoredWidget[][] {
  const small = (w?: StoredWidget) => !!w && sizeOf(w) === "small";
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
  const { widgets, addWidget, goTab, setDraft, removeWidget, restoreWidget, duplicateWidget, togglePin, patchWidgetState, me, showToast, tab } = useApp();
  const [sel, setSel] = useState<StoredWidget | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [gallery, setGallery] = useState(false);

  // Android Back closes the gallery.
  useEffect(() => {
    if (!gallery || tab !== 0) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setGallery(false);
      return true;
    });
    return () => sub.remove();
  }, [gallery, tab]);

  if (gallery) return <Templates onBack={() => setGallery(false)} />;

  const max = me?.maxWidgets ?? 6;
  const sorted = [...widgets].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.createdAt - a.createdAt);
  const shown = sorted.filter((w) => (filter === "all" ? true : filter === "pinned" ? !!w.pinned : sizeOf(w) === filter));
  const featured = TEMPLATES.filter((t) => t.featured);

  const act = (label: string, icon: (typeof ICONS)[keyof typeof ICONS], run: () => void, danger = false) => (
    <TextButton key={label} onClick={() => { setSel(null); run(); }} modifiers={[fillMaxWidth()]}>
      <Icon source={icon} size={22} tint={danger ? colors.error : colors.onSurface} />
      <Spacer modifiers={[width(16)]} />
      <Text color={danger ? colors.error : colors.onSurface} style={{ typography: "bodyLarge" }} modifiers={[weight(1)]}>{label}</Text>
    </TextButton>
  );

  const del = (w: StoredWidget) => {
    removeWidget(w.id);
    showToast(`Deleted ${w.spec.title}`, { label: "Undo", run: () => restoreWidget(w) });
  };

  return (
    <Surface modifiers={[fillMaxSize()]}>
      <Box modifiers={[fillMaxSize()]}>
        <Column modifiers={[fillMaxSize()]}>
          <TopAppBar>
            <TopAppBar.Title>
              <Column>
                <Text style={{ typography: "headlineMedium", fontWeight: "800" }}>My widgets</Text>
                <Text color={colors.onSurfaceVariant} style={{ typography: "labelMedium" }}>{`${widgets.length} of ${max} used`}</Text>
              </Column>
            </TopAppBar.Title>
          </TopAppBar>

          <LazyColumn modifiers={[fillMaxWidth(), weight(1)]} verticalArrangement={{ spacedBy: 12 }} contentPadding={{ start: 16, end: 16, top: 4, bottom: 190 }}>
            {widgets.length > 0 ? (
              <>
                <LinearWavyProgressIndicator progress={Math.min(1, widgets.length / max)} color={colors.primary} trackColor={colors.surfaceContainerHighest} modifiers={[fillMaxWidth()]} />
                <LazyRow horizontalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth()]}>
                  {FILTERS.map((f) => (
                    <FilterChip key={f.v} selected={filter === f.v} onClick={() => setFilter(f.v)}>
                      <FilterChip.Label>
                        <Text>{f.label}</Text>
                      </FilterChip.Label>
                    </FilterChip>
                  ))}
                </LazyRow>
              </>
            ) : null}

            {widgets.length === 0 ? (
              <Column horizontalAlignment="center" verticalArrangement={{ spacedBy: 12 }} modifiers={[fillMaxWidth(), paddingAll(20)]}>
                <Box contentAlignment="center" modifiers={[size(132, 132), clip(Shapes.Material.Cookie12Sided), background(colors.primaryContainer)]}>
                  <Icon source={ICONS.widgets} size={60} tint={colors.onPrimaryContainer} />
                </Box>
                <Text color={colors.onSurface} style={{ typography: "headlineMedium", fontWeight: "800", textAlign: "center" }}>Make your first widget</Text>
                <Text color={colors.onSurfaceVariant} style={{ typography: "bodyLarge", textAlign: "center" }}>Describe one with AI, or start from a free template.</Text>
              </Column>
            ) : shown.length === 0 ? (
              <Text color={colors.onSurfaceVariant} modifiers={[paddingAll(12)]}>Nothing matches this filter.</Text>
            ) : (
              toRows(shown).map((row) => (
                <Row key={row[0].id} horizontalArrangement={{ spacedBy: 12 }} modifiers={[fillMaxWidth()]}>
                  {row.map((w) => (
                    <WidgetCard key={w.id} widget={w} modifiers={[weight(1)]} onChange={(fn) => patchWidgetState(w.id, fn)} onLongClick={() => setSel(w)} />
                  ))}
                  {row.length === 1 && sizeOf(row[0]) === "small" ? <Spacer modifiers={[weight(1)]} /> : null}
                </Row>
              ))
            )}

            <Row verticalAlignment="center" modifiers={[fillMaxWidth(), padding(0, 12, 0, 0)]}>
              <Text color={colors.onSurface} style={{ typography: "titleLarge", fontWeight: "700" }} modifiers={[weight(1)]}>Free templates</Text>
              <TextButton onClick={() => setGallery(true)}>
                <Text>{`See all ${TEMPLATES.length}`}</Text>
              </TextButton>
            </Row>
            <LazyRow horizontalArrangement={{ spacedBy: 12 }} modifiers={[fillMaxWidth()]}>
              {featured.map((t) => (
                <Column key={t.id} verticalArrangement={{ spacedBy: 6 }} modifiers={[size(176, 200)]}>
                  <Box modifiers={[clickable(() => { track("template_used", { id: t.id }); if (addWidget(t.spec, t.name)) showToast(`${t.name} added`); })]}>
                    <WidgetCard widget={{ id: `tpl-${t.id}`, spec: t.spec, prompt: "", createdAt: 0, state: { counters: {}, checks: {} } }} modifiers={[fillMaxWidth()]} />
                  </Box>
                  <Text color={colors.onSurface} style={{ typography: "labelLarge", fontWeight: "600" }} maxLines={1} overflow="ellipsis">{`${t.emoji} ${t.name}`}</Text>
                </Column>
              ))}
            </LazyRow>
            {widgets.length > 0 ? (
              <Text color={colors.onSurfaceVariant} style={{ typography: "bodySmall" }}>Press and hold a widget for more actions.</Text>
            ) : null}
          </LazyColumn>
        </Column>

        <Box modifiers={[align("bottomEnd"), padding(0, 0, 16, 104)]}>
          <ExtendedFloatingActionButton onClick={() => goTab(1)}>
            <ExtendedFloatingActionButton.Icon>
              <Icon source={ICONS.flare} />
            </ExtendedFloatingActionButton.Icon>
            <ExtendedFloatingActionButton.Text>
              <Text>New widget</Text>
            </ExtendedFloatingActionButton.Text>
          </ExtendedFloatingActionButton>
        </Box>

        {sel ? (
          <ModalBottomSheet onDismissRequest={() => setSel(null)} skipPartiallyExpanded containerColor={colors.surfaceContainerLow}>
            <Column verticalArrangement={{ spacedBy: 2 }} modifiers={[fillMaxWidth(), padding(16, 0, 16, 24)]}>
              <Text color={colors.onSurface} style={{ typography: "titleLarge", fontWeight: "800" }} modifiers={[padding(8, 0, 8, 8)]}>{sel.spec.title}</Text>
              {act("Add to home screen", ICONS.home, () =>
                void addToHomeScreen(sel).then((r) => showToast(r === "requested" ? "Confirm in your launcher to place it" : "Home-screen widgets need the installed app, not Expo Go")),
              )}
              {act("Edit with AI", ICONS.edit, () => { setDraft({ editId: sel.id, spec: sel.spec }); goTab(1); })}
              {act(sel.pinned ? "Unpin" : "Pin to top", ICONS.keep, () => togglePin(sel.id))}
              {act("Duplicate", ICONS.contentCopy, () => { if (duplicateWidget(sel.id)) showToast("Duplicated"); })}
              {act("Share", ICONS.share, () => void Share.share({ title: sel.spec.title, message: JSON.stringify(sel.spec, null, 2) }))}
              {act("Delete", ICONS.delete, () => del(sel), true)}
            </Column>
          </ModalBottomSheet>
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
