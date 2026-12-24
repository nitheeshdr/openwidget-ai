import {
  Box,
  Card,
  Column,
  FilledTonalIconButton,
  FilterChip,
  Icon,
  IconButton,
  ModalBottomSheet,
  FilledTonalButton,
  LazyColumn,
  LazyRow,
  OutlinedTextField,
  Row,
  Shape,
  Spacer,
  Surface,
  Text,
  TopAppBar,
  useMaterialColors,
  useNativeState,
} from "@expo/ui/jetpack-compose";
import { Shapes, background, clickable, clip, fillMaxSize, fillMaxWidth, padding, paddingAll, size, weight, width } from "@expo/ui/jetpack-compose/modifiers";
import React, { useMemo, useState } from "react";
import { useListEndSpace } from "../ads/AdsProvider";
import { NativeSlot, useNativeSlot } from "../ads/NativeSlot";
import { track } from "../analytics";
import { WidgetCard } from "../components/WidgetCompose";
import { ICONS } from "../icons";
import { useApp } from "../state";
import { CATEGORIES, TEMPLATES, type Template, type TemplateCategory } from "../templates";
import type { StoredWidget } from "../types";
import { AppHost } from "../ui";

/** Smaller categories get no ad: it would outweigh the templates. */
const MIN_CATEGORY = 3;

const asWidget = (t: Template): StoredWidget => ({ id: `tpl-${t.id}`, spec: t.spec, prompt: "", createdAt: 0, state: { counters: {}, checks: {} } });

function Content() {
  const colors = useMaterialColors();
  const listEnd = useListEndSpace();
  const { addWidget, showToast, tab } = useApp();
  const ads = [useNativeSlot(tab === 3), useNativeSlot(tab === 3)];
  const query = useNativeState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<TemplateCategory | "All">("All");
  const [grid, setGrid] = useState(false);
  const [sel, setSel] = useState<Template | null>(null);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return TEMPLATES.filter((t) => (cat === "All" || t.category === cat) && (!needle || `${t.name} ${t.desc} ${t.category}`.toLowerCase().includes(needle)));
  }, [q, cat]);

  const add = (t: Template) => {
    track("template_used", { id: t.id });
    if (addWidget(t.spec, t.name)) showToast(`${t.name} added to your widgets`);
  };

  // Sections: one per category (or just the chosen one), so the list reads as a catalogue.
  const sections = CATEGORIES.map((c) => ({ category: c, items: list.filter((t) => t.category === c) })).filter((s) => s.items.length > 0);

  const listRow = (t: Template) => (
    <Card key={t.id} border={{ width: 1, color: colors.outlineVariant }} modifiers={[fillMaxWidth(), clickable(() => setSel(t))]} colors={{ containerColor: colors.surfaceContainerLow, contentColor: colors.onSurface }}>
      <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 14 }} modifiers={[fillMaxWidth(), paddingAll(14)]}>
        <Box contentAlignment="center" modifiers={[size(52, 52), clip(Shapes.Material.Cookie9Sided), background(colors.primaryContainer)]}>
          <Text style={{ fontSize: 24 }}>{t.emoji}</Text>
        </Box>
        <Column modifiers={[weight(1)]}>
          <Text color={colors.onSurface} style={{ typography: "titleMedium", fontWeight: "700" }} maxLines={1} overflow="ellipsis">{t.name}</Text>
          <Text color={colors.onSurfaceVariant} style={{ typography: "bodyMedium" }} maxLines={1} overflow="ellipsis">{t.desc}</Text>
          <Text color={colors.primary} style={{ typography: "labelSmall", fontWeight: "600" }}>{`${t.spec.size ?? "medium"} · ${t.spec.blocks.length} ${t.spec.blocks.length === 1 ? "block" : "blocks"}`}</Text>
        </Column>
        <IconButton onClick={() => add(t)}>
          <Icon source={ICONS.add} tint={colors.primary} contentDescription={`Add ${t.name}`} />
        </IconButton>
      </Row>
    </Card>
  );

  const gridTile = (t: Template) => (
    <Card key={t.id} border={{ width: 1, color: colors.outlineVariant }} modifiers={[weight(1), clickable(() => setSel(t))]} colors={{ containerColor: colors.surfaceContainerLow, contentColor: colors.onSurface }}>
      <Column verticalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth(), paddingAll(14)]}>
        <Row verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Box contentAlignment="center" modifiers={[size(48, 48), clip(Shapes.Material.Cookie9Sided), background(colors.primaryContainer)]}>
            <Text style={{ fontSize: 22 }}>{t.emoji}</Text>
          </Box>
          <Spacer modifiers={[weight(1)]} />
          <FilledTonalIconButton onClick={() => add(t)}>
            <Icon source={ICONS.add} contentDescription={`Add ${t.name}`} />
          </FilledTonalIconButton>
        </Row>
        <Text color={colors.onSurface} style={{ typography: "titleMedium", fontWeight: "700" }} maxLines={1} overflow="ellipsis">{t.name}</Text>
        <Text color={colors.onSurfaceVariant} style={{ typography: "bodySmall" }} maxLines={2} overflow="ellipsis">{t.desc}</Text>
      </Column>
    </Card>
  );

  const header = (title: string, n: number) => (
    <Row verticalAlignment="center" modifiers={[fillMaxWidth(), padding(4, 10, 4, 0)]}>
      <Text color={colors.primary} style={{ typography: "titleSmall", fontWeight: "700" }} modifiers={[weight(1)]}>{title}</Text>
      <Text color={colors.onSurfaceVariant} style={{ typography: "labelMedium" }}>{`${n}`}</Text>
    </Row>
  );

  return (
    <Surface modifiers={[fillMaxSize()]}>
      <Column modifiers={[fillMaxSize()]}>
        <TopAppBar>
          <TopAppBar.Title>
            <Column>
              <Text style={{ typography: "headlineMedium", fontWeight: "800" }}>Templates</Text>
              <Text color={colors.onSurfaceVariant} style={{ typography: "labelMedium" }}>{`${TEMPLATES.length} free · no credits`}</Text>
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

        <Column verticalArrangement={{ spacedBy: 10 }} modifiers={[fillMaxWidth(), padding(16, 4, 16, 8)]}>
          <OutlinedTextField value={query} singleLine shape={Shape.Pill({})} onValueChange={setQ} modifiers={[fillMaxWidth()]} keyboardOptions={{ capitalization: "none", imeAction: "search" }}>
            <OutlinedTextField.Placeholder>
              <Text>Search templates</Text>
            </OutlinedTextField.Placeholder>
            <OutlinedTextField.LeadingIcon>
              <Icon source={ICONS.search} />
            </OutlinedTextField.LeadingIcon>
          </OutlinedTextField>
          <LazyRow horizontalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth()]}>
            {(["All", ...CATEGORIES] as const).map((c) => (
              <FilterChip key={c} selected={cat === c} onClick={() => setCat(c)}>
                <FilterChip.Label>
                  <Text>{c}</Text>
                </FilterChip.Label>
              </FilterChip>
            ))}
          </LazyRow>
        </Column>

        <LazyColumn modifiers={[fillMaxWidth(), weight(1)]} verticalArrangement={{ spacedBy: 10 }} contentPadding={{ start: 16, end: 16, top: 0, bottom: listEnd }}>
          {list.length === 0 ? (
            <Text color={colors.onSurfaceVariant} modifiers={[paddingAll(12)]}>No templates match your search.</Text>
          ) : (
            sections.flatMap((s, i) => {
              const out: React.ReactNode[] = [React.cloneElement(header(s.category, s.items.length), { key: `h-${s.category}` })];
              if (grid) {
                for (let i = 0; i < s.items.length; i += 2) {
                  const r = s.items.slice(i, i + 2);
                  out.push(
                    <Row key={`g-${r[0].id}`} horizontalArrangement={{ spacedBy: 12 }} verticalAlignment="top" modifiers={[fillMaxWidth(), padding(0, 0, 0, 6)]}>
                      {r.map(gridTile)}
                      {r.length === 1 ? <Spacer modifiers={[weight(1)]} /> : null}
                    </Row>,
                  );
                }
              } else s.items.forEach((t) => out.push(listRow(t)));
              // Full catalogue: ads after the first and third sections. One category: an ad at the end, if there are enough templates
              // above it. It reuses the ad that is already loaded, so changing category never requests another. Search results have none.
              const slot = q.trim() ? undefined : cat === "All" ? (i % 2 === 0 && i < sections.length - 1 ? ads[i / 2] : undefined) : s.items.length >= MIN_CATEGORY ? ads[0] : undefined;
              if (slot) out.push(<NativeSlot key={`ad-${i}`} state={slot} />);
              return out;
            })
          )}
        </LazyColumn>
      </Column>
      {sel ? (
        <ModalBottomSheet onDismissRequest={() => setSel(null)} skipPartiallyExpanded containerColor={colors.surfaceContainerLow}>
          <Column verticalArrangement={{ spacedBy: 12 }} modifiers={[fillMaxWidth(), padding(16, 0, 16, 24)]}>
            <Text color={colors.onSurface} style={{ typography: "titleLarge", fontWeight: "800" }}>{`${sel.emoji} ${sel.name}`}</Text>
            <Text color={colors.onSurfaceVariant} style={{ typography: "bodyMedium" }}>{`${sel.desc} · ${sel.category}`}</Text>
            <WidgetCard widget={asWidget(sel)} modifiers={[fillMaxWidth()]} />
            <FilledTonalButton onClick={() => { const t = sel; setSel(null); add(t); }} modifiers={[fillMaxWidth()]}>
              <Icon source={ICONS.add} size={18} />
              <Spacer modifiers={[width(8)]} />
              <Text>Add to my widgets</Text>
            </FilledTonalButton>
          </Column>
        </ModalBottomSheet>
      ) : null}
    </Surface>
  );
}

export default function Templates() {
  return (
    <AppHost style={{ flex: 1 }}>
      <Content />
    </AppHost>
  );
}
