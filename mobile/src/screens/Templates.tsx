import {
  Box,
  Card,
  Column,
  FilterChip,
  Icon,
  IconButton,
  LazyColumn,
  LazyRow,
  OutlinedTextField,
  Row,
  Spacer,
  Surface,
  Text,
  TopAppBar,
  useMaterialColors,
  useNativeState,
} from "@expo/ui/jetpack-compose";
import { clickable, fillMaxSize, fillMaxWidth, height, paddingAll, weight } from "@expo/ui/jetpack-compose/modifiers";
import React, { useMemo, useState } from "react";
import { track } from "../analytics";
import { WidgetCard } from "../components/WidgetCompose";
import { ICONS } from "../icons";
import { useApp } from "../state";
import { CATEGORIES, TEMPLATES, type Template, type TemplateCategory } from "../templates";
import type { StoredWidget } from "../types";

const asWidget = (t: Template): StoredWidget => ({ id: `tpl-${t.id}`, spec: t.spec, prompt: "", createdAt: 0, state: { counters: {}, checks: {} } });

/** Free template gallery: search, category chips, live previews. Tap a preview to add it. */
export default function Templates({ onBack }: { onBack: () => void }) {
  const colors = useMaterialColors();
  const { addWidget, showToast } = useApp();
  const query = useNativeState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<TemplateCategory | "All">("All");

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return TEMPLATES.filter((t) => (cat === "All" || t.category === cat) && (!needle || `${t.name} ${t.desc} ${t.category}`.toLowerCase().includes(needle)));
  }, [q, cat]);

  const add = (t: Template) => {
    track("template_used", { id: t.id });
    if (addWidget(t.spec, t.name)) showToast(`${t.name} added`);
  };

  // Two columns: pair the list into rows.
  const rows: Template[][] = [];
  for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2));

  const tile = (t: Template) => (
    <Column key={t.id} verticalArrangement={{ spacedBy: 8 }} modifiers={[weight(1)]}>
      <Box modifiers={[clickable(() => add(t))]}>
        <WidgetCard widget={asWidget(t)} modifiers={[fillMaxWidth()]} />
      </Box>
      <Row verticalAlignment="center" modifiers={[fillMaxWidth()]}>
        <Column modifiers={[weight(1)]}>
          <Text color={colors.onSurface} style={{ typography: "titleSmall", fontWeight: "700" }} maxLines={1} overflow="ellipsis">{`${t.emoji} ${t.name}`}</Text>
          <Text color={colors.onSurfaceVariant} style={{ typography: "bodySmall" }} maxLines={1} overflow="ellipsis">{t.desc}</Text>
        </Column>
        <IconButton onClick={() => add(t)}>
          <Icon source={ICONS.add} tint={colors.primary} />
        </IconButton>
      </Row>
    </Column>
  );

  return (
    <Surface modifiers={[fillMaxSize()]}>
      <Column modifiers={[fillMaxSize()]}>
        <TopAppBar>
          <TopAppBar.NavigationIcon>
            <IconButton onClick={onBack}>
              <Icon source={ICONS.arrowBack} />
            </IconButton>
          </TopAppBar.NavigationIcon>
          <TopAppBar.Title>
            <Text style={{ typography: "titleLarge", fontWeight: "800" }}>Free templates</Text>
          </TopAppBar.Title>
        </TopAppBar>

        <Column verticalArrangement={{ spacedBy: 10 }} modifiers={[fillMaxWidth(), paddingAll(16)]}>
          <OutlinedTextField value={query} singleLine onValueChange={setQ} modifiers={[fillMaxWidth()]} keyboardOptions={{ capitalization: "none", imeAction: "search" }}>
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

        <LazyColumn modifiers={[fillMaxWidth(), weight(1)]} verticalArrangement={{ spacedBy: 16 }} contentPadding={{ start: 16, end: 16, top: 4, bottom: 130 }}>
          {rows.length === 0 ? (
            <Text color={colors.onSurfaceVariant} modifiers={[paddingAll(12)]}>No templates match.</Text>
          ) : (
            rows.map((r) => (
              <Row key={r[0].id} horizontalArrangement={{ spacedBy: 12 }} verticalAlignment="top" modifiers={[fillMaxWidth()]}>
                {r.map(tile)}
                {r.length === 1 ? <Spacer modifiers={[weight(1)]} /> : null}
              </Row>
            ))
          )}
        </LazyColumn>
      </Column>
    </Surface>
  );
}
