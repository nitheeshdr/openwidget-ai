import {
  Box,
  Column,
  FilledTonalIconButton,
  FilterChip,
  Icon,
  IconButton,
  LazyColumn,
  FilledTonalButton,
  LazyRow,
  ModalBottomSheet,
  Row,
  Spacer,
  Surface,
  Text,
  TextButton,
  TopAppBar,
  useMaterialColors,
} from "@expo/ui/jetpack-compose";
import { Shapes, background, clip, fillMaxSize, fillMaxWidth, padding, paddingAll, size, weight, width } from "@expo/ui/jetpack-compose/modifiers";
import React, { useEffect, useState } from "react";
import { Share } from "react-native";
import { BannerSlot } from "../ads/BannerSlot";
import { NativeSlot, useNativeSlot } from "../ads/NativeSlot";
import { WidgetCard } from "../components/WidgetCompose";
import { addToHomeScreen } from "../homeWidget";
import { ICONS } from "../icons";
import { useApp } from "../state";
import type { StoredWidget } from "../types";
import { AppHost } from "../ui";

type Filter = "all" | "pinned" | "small" | "medium" | "large";
const FILTERS: { v: Filter; label: string }[] = [
  { v: "all", label: "All" },
  { v: "pinned", label: "Pinned" },
  { v: "small", label: "Small" },
  { v: "medium", label: "Medium" },
  { v: "large", label: "Large" },
];
/** Rows of widgets needed before an ad goes in the middle. */
const LONG_LIST = 4;
const sizeOf = (w: StoredWidget) => w.spec.size ?? "medium";

/** Pairs consecutive small widgets into one row; everything else gets its own row. */
function toRows(ws: StoredWidget[], grid = false): StoredWidget[][] {
  if (grid) {
    const out: StoredWidget[][] = [];
    for (let i = 0; i < ws.length; i += 2) out.push(ws.slice(i, i + 2));
    return out;
  }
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
  const { widgets, goTab, setDraft, removeWidget, restoreWidget, duplicateWidget, togglePin, patchWidgetState, me, showToast, tab } = useApp();
  const [sel, setSel] = useState<StoredWidget | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [grid, setGrid] = useState(false);
  const max = me?.maxWidgets ?? 6;
  // Every tab stays mounted, so wait until this one has been opened before asking for an ad, then keep it.
  const [seen, setSeen] = useState(tab === 0);
  useEffect(() => {
    if (tab === 0) setSeen(true);
  }, [tab]);
  const sorted = [...widgets].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.createdAt - a.createdAt);
  const shown = sorted.filter((w) => (filter === "all" ? true : filter === "pinned" ? !!w.pinned : sizeOf(w) === filter));

  const rows = toRows(shown, grid);
  // A long, unfiltered list also gets one native ad in the middle; there is always more content than ads.
  const long = filter === "all" && rows.length >= LONG_LIST;
  const nativeAd = useNativeSlot(tab === 0 && long);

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
            <TopAppBar.Actions>
              <Row horizontalArrangement={{ spacedBy: 4 }}>
                {grid ? (
                  <IconButton onClick={() => setGrid(false)}>
                    <Icon source={ICONS.viewList} tint={colors.onSurfaceVariant} contentDescription="List view" />
                  </IconButton>
                ) : (
                  <FilledTonalIconButton onClick={() => setGrid(false)}>
                    <Icon source={ICONS.viewList} contentDescription="List view" />
                  </FilledTonalIconButton>
                )}
                {grid ? (
                  <FilledTonalIconButton onClick={() => setGrid(true)}>
                    <Icon source={ICONS.gridView} contentDescription="Grid view" />
                  </FilledTonalIconButton>
                ) : (
                  <IconButton onClick={() => setGrid(true)}>
                    <Icon source={ICONS.gridView} tint={colors.onSurfaceVariant} contentDescription="Grid view" />
                  </IconButton>
                )}
              </Row>
            </TopAppBar.Actions>
          </TopAppBar>

          <LazyColumn modifiers={[fillMaxWidth(), weight(1)]} verticalArrangement={{ spacedBy: 12 }} contentPadding={{ start: 16, end: 16, top: 4, bottom: 130 }}>
            {widgets.length > 0 ? (
              <>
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
                <Row horizontalArrangement={{ spacedBy: 10 }}>
                  <FilledTonalButton onClick={() => goTab(1)}>
                    <Icon source={ICONS.flare} size={18} />
                    <Spacer modifiers={[width(8)]} />
                    <Text>Create with AI</Text>
                  </FilledTonalButton>
                  <FilledTonalButton onClick={() => goTab(3)}>
                    <Icon source={ICONS.gridView} size={18} />
                    <Spacer modifiers={[width(8)]} />
                    <Text>Templates</Text>
                  </FilledTonalButton>
                </Row>
              </Column>
            ) : shown.length === 0 ? (
              <Text color={colors.onSurfaceVariant} modifiers={[paddingAll(12)]}>Nothing matches this filter.</Text>
            ) : (
              rows.flatMap((row, i) => [
                <Row key={row[0].id} horizontalArrangement={{ spacedBy: 12 }} modifiers={[fillMaxWidth()]}>
                  {row.map((w) => (
                    <WidgetCard key={w.id} widget={w} modifiers={[weight(1)]} onChange={(fn) => patchWidgetState(w.id, fn)} onLongClick={() => setSel(w)} />
                  ))}
                  {row.length === 1 && (grid || sizeOf(row[0]) === "small") ? <Spacer modifiers={[weight(1)]} /> : null}
                </Row>,
                long && i === 1 ? <NativeSlot key="ad" state={nativeAd} /> : null,
              ])
            )}

            {widgets.length > 0 ? (
              <Text color={colors.onSurfaceVariant} style={{ typography: "bodySmall" }}>Press and hold a widget for more actions.</Text>
            ) : null}
            {seen && shown.length > 0 ? <BannerSlot /> : null}
          </LazyColumn>
        </Column>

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
