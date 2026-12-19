import {
  Box,
  Checkbox,
  Column,
  FilledIconButton,
  FilledTonalIconButton,
  Icon,
  IconButton,
  OutlinedTextField,
  LinearWavyProgressIndicator,
  Row,
  Surface,
  Text,
  useMaterialColors,
  useNativeState,
  type MaterialColors,
} from "@expo/ui/jetpack-compose";
import {
  Shapes,
  background,
  clip,
  combinedClickable,
  fillMaxWidth,
  paddingAll,
  size,
  weight,
} from "@expo/ui/jetpack-compose/modifiers";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import { ICONS } from "../icons";
import { uid, type Block, type StoredWidget, type TodoItem, type WidgetColor, type WidgetState } from "../types";

type Updater = (fn: (s: WidgetState) => WidgetState) => void;
type SurfaceModifiers = React.ComponentProps<typeof Surface>["modifiers"];

function palette(c: MaterialColors, color: WidgetColor = "primary") {
  switch (color) {
    case "secondary":
      return { bg: c.secondaryContainer, fg: c.onSecondaryContainer, accent: c.secondary, onAccent: c.onSecondary };
    case "tertiary":
      return { bg: c.tertiaryContainer, fg: c.onTertiaryContainer, accent: c.tertiary, onAccent: c.onTertiary };
    case "error":
      return { bg: c.errorContainer, fg: c.onErrorContainer, accent: c.error, onAccent: c.onError };
    case "neutral":
      return { bg: c.surfaceContainerHigh, fg: c.onSurface, accent: c.primary, onAccent: c.onPrimary };
    default:
      return { bg: c.primaryContainer, fg: c.onPrimaryContainer, accent: c.primary, onAccent: c.onPrimary };
  }
}
type Pal = ReturnType<typeof palette>;

const TYPO = {
  display: "displaySmall",
  headline: "headlineMedium",
  title: "titleLarge",
  body: "bodyLarge",
  label: "labelLarge",
} as const;

// Stock Material 3 Expressive shapes for the emoji badge, varied per widget colour.
const BADGE = {
  primary: Shapes.Material.Cookie9Sided,
  secondary: Shapes.Material.Clover4Leaf,
  tertiary: Shapes.Material.SoftBurst,
  error: Shapes.Material.Cookie6Sided,
  neutral: Shapes.Material.Cookie12Sided,
} as const;

function ClockText({ block, fg }: { block: Extract<Block, { type: "clock" }>; fg: string }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), block.showSeconds ? 1000 : 15000);
    return () => clearInterval(t);
  }, [block.showSeconds]);
  const text = now.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    second: block.showSeconds ? "2-digit" : undefined,
    hour12: block.format !== "24h",
  });
  return (
    <Text color={fg} style={{ typography: "displayMedium", fontWeight: "800" }}>
      {text}
    </Text>
  );
}

function CountdownText({ block, fg }: { block: Extract<Block, { type: "countdown" }>; fg: string }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);
  const diff = new Date(block.target).getTime() - Date.now();
  let big = "–";
  if (!Number.isNaN(diff)) {
    if (diff <= 0) big = "🎉 Today";
    else {
      const d = Math.floor(diff / 864e5);
      const h = Math.floor((diff % 864e5) / 36e5);
      const m = Math.floor((diff % 36e5) / 6e4);
      big = d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
    }
  }
  return (
    <Column>
      <Text color={fg} style={{ typography: "displaySmall", fontWeight: "800" }}>
        {big}
      </Text>
      <Text color={fg} style={{ typography: "labelLarge" }}>
        {block.label}
      </Text>
    </Column>
  );
}

/** Editable to-do list: tick, add and remove tasks. State lives in widget.state.lists, seeded from the spec. */
function TodoBlock({ block, index, widget, pal, onChange }: { block: Extract<Block, { type: "todo" }>; index: number; widget: StoredWidget; pal: Pal; onChange?: Updater }) {
  const { fg, accent, onAccent } = pal;
  const text = useNativeState("");
  const [draft, setDraft] = useState("");
  const items: TodoItem[] = widget.state.lists?.[index] ?? (block.items ?? []).map((t, n) => ({ id: `seed-${n}`, text: t, done: false }));
  const edit = (fn: (list: TodoItem[]) => TodoItem[]) => onChange?.((s) => ({ ...s, lists: { ...(s.lists ?? {}), [index]: fn(s.lists?.[index] ?? items) } }));
  const add = (value?: string) => {
    const t = (value ?? draft).trim().slice(0, 80);
    if (!t || items.length >= 30) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    edit((l) => [...l, { id: uid(), text: t, done: false }]);
    text.value = "";
    setDraft("");
  };
  const open = items.filter((x) => !x.done).length;
  return (
    <Column verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth()]}>
      <Text color={fg} style={{ typography: "labelLarge" }}>{items.length ? `${open} of ${items.length} left` : "Nothing to do"}</Text>
      {items.map((item) => (
        <Row key={item.id} verticalAlignment="center" horizontalArrangement={{ spacedBy: 2 }} modifiers={[fillMaxWidth()]}>
          <Checkbox
            value={item.done}
            enabled={!!onChange}
            colors={{ checkedColor: accent, checkmarkColor: onAccent, uncheckedColor: fg }}
            onCheckedChange={(v) => {
              void Haptics.selectionAsync();
              edit((l) => l.map((x) => (x.id === item.id ? { ...x, done: v } : x)));
            }}
          />
          <Text color={fg} style={{ typography: "bodyLarge", textDecoration: item.done ? "lineThrough" : "none" }} modifiers={[weight(1)]}>{item.text}</Text>
          {onChange ? (
            <IconButton onClick={() => edit((l) => l.filter((x) => x.id !== item.id))}>
              <Icon source={ICONS.close} size={20} tint={fg} contentDescription="Remove" />
            </IconButton>
          ) : null}
        </Row>
      ))}
      <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth()]}>
        <OutlinedTextField
          value={text}
          singleLine
          enabled={!!onChange}
          onValueChange={setDraft}
          keyboardOptions={{ capitalization: "sentences", imeAction: "done" }}
          keyboardActions={{ onDone: (v: string) => add(v) }}
          modifiers={[weight(1)]}>
          <OutlinedTextField.Placeholder>
            <Text>{block.placeholder ?? "Add a task"}</Text>
          </OutlinedTextField.Placeholder>
        </OutlinedTextField>
        <FilledIconButton onClick={() => add()} enabled={!!onChange} colors={{ containerColor: accent, contentColor: onAccent }}>
          <Icon source={ICONS.add} contentDescription="Add task" />
        </FilledIconButton>
      </Row>
    </Column>
  );
}

function BlockView({
  block,
  index,
  widget,
  pal,
  badge,
  onChange,
}: {
  block: Block;
  index: number;
  widget: StoredWidget;
  pal: Pal;
  badge: (typeof BADGE)[keyof typeof BADGE];
  onChange?: Updater;
}) {
  const { fg, accent, onAccent } = pal;
  switch (block.type) {
    case "text":
      return (
        <Text color={fg} style={{ typography: TYPO[block.style ?? "body"] }}>
          {block.text}
        </Text>
      );
    case "emoji":
      return (
        <Box contentAlignment="center" modifiers={[size(64, 64), clip(badge), background(accent)]}>
          <Text style={{ fontSize: 30 }}>{block.emoji}</Text>
        </Box>
      );
    case "stat":
      return (
        <Column>
          <Text color={fg} style={{ typography: "labelLarge" }}>
            {block.label}
          </Text>
          <Text color={fg} style={{ typography: "displayMedium", fontWeight: "800" }}>
            {block.value}
            {block.unit ? ` ${block.unit}` : ""}
          </Text>
          {block.hint ? (
            <Text color={fg} style={{ typography: "bodyMedium" }}>
              {block.hint}
            </Text>
          ) : null}
        </Column>
      );
    case "clock":
      return <ClockText block={block} fg={fg} />;
    case "date":
      return (
        <Text color={fg} style={{ typography: "titleMedium" }}>
          {new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
        </Text>
      );
    case "countdown":
      return <CountdownText block={block} fg={fg} />;
    case "progress":
      return (
        <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxWidth()]}>
          <Row horizontalArrangement="spaceBetween" modifiers={[fillMaxWidth()]}>
            <Text color={fg} style={{ typography: "labelLarge" }}>
              {block.label}
            </Text>
            <Text color={fg} style={{ typography: "labelLarge" }}>{`${Math.round(block.value)}%`}</Text>
          </Row>
          <LinearWavyProgressIndicator
            progress={Math.max(0, Math.min(1, block.value / 100))}
            color={accent}
            trackColor={onAccent}
            modifiers={[fillMaxWidth()]}
          />
        </Column>
      );
    case "quote":
      return (
        <Column verticalArrangement={{ spacedBy: 4 }}>
          <Text color={fg} style={{ typography: "titleLarge", fontStyle: "italic" }}>{`“${block.text}”`}</Text>
          {block.author ? (
            <Text color={fg} style={{ typography: "labelLarge" }}>{`— ${block.author}`}</Text>
          ) : null}
        </Column>
      );
    case "counter": {
      const step = block.step ?? 1;
      const value = widget.state.counters[index] ?? block.start ?? 0;
      const bump = (delta: number) => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onChange?.((s) => ({ ...s, counters: { ...s.counters, [index]: value + delta } }));
      };
      return (
        <Row horizontalArrangement="spaceBetween" verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Column>
            <Text color={fg} style={{ typography: "labelLarge" }}>
              {block.label}
            </Text>
            <Text color={fg} style={{ typography: "displayMedium", fontWeight: "800" }}>{`${value}`}</Text>
          </Column>
          <Row horizontalArrangement={{ spacedBy: 8 }}>
            <FilledTonalIconButton onClick={() => bump(-step)} enabled={!!onChange}>
              <Icon source={ICONS.remove} contentDescription="Decrease" />
            </FilledTonalIconButton>
            <FilledIconButton onClick={() => bump(step)} enabled={!!onChange} colors={{ containerColor: accent, contentColor: onAccent }}>
              <Icon source={ICONS.add} contentDescription="Increase" />
            </FilledIconButton>
          </Row>
        </Row>
      );
    }
    case "todo":
      return <TodoBlock block={block} index={index} widget={widget} pal={pal} onChange={onChange} />;
    case "checklist":
      return (
        <Column>
          {block.items.map((item, i) => {
            const key = `${index}:${i}`;
            const done = widget.state.checks[key] ?? item.done ?? false;
            return (
              <Row key={key} verticalAlignment="center" horizontalArrangement={{ spacedBy: 4 }}>
                <Checkbox
                  value={done}
                  enabled={!!onChange}
                  colors={{ checkedColor: accent, checkmarkColor: onAccent, uncheckedColor: fg }}
                  onCheckedChange={(v) => {
                    void Haptics.selectionAsync();
                    onChange?.((s) => ({ ...s, checks: { ...s.checks, [key]: v } }));
                  }}
                />
                <Text color={fg} style={{ typography: "bodyLarge", textDecoration: done ? "lineThrough" : "none" }}>
                  {item.text}
                </Text>
              </Row>
            );
          })}
        </Column>
      );
  }
}

/** A widget rendered with stock Material 3 components. Must be placed inside a Compose Host. */
export function WidgetCard({
  widget,
  onChange,
  onLongClick,
  modifiers = [],
}: {
  widget: StoredWidget;
  onChange?: Updater;
  onLongClick?: () => void;
  modifiers?: SurfaceModifiers;
}) {
  const colors = useMaterialColors();
  const { spec } = widget;
  const pal = palette(colors, spec.color);
  const badge = BADGE[spec.color ?? "primary"];
  const extra = onLongClick ? [combinedClickable({ onLongClick })] : [];

  return (
    <Surface color={pal.bg} contentColor={pal.fg} modifiers={[clip(Shapes.RoundedCorner(32)), ...extra, ...(modifiers ?? [])]}>
      <Column verticalArrangement={{ spacedBy: 12 }} modifiers={[paddingAll(20), fillMaxWidth()]}>
        <Text color={pal.fg} style={{ typography: "labelLarge", fontWeight: "700" }} maxLines={1} overflow="ellipsis">
          {spec.title}
        </Text>
        {spec.blocks.map((b, i) => (
          <BlockView key={i} block={b} index={i} widget={widget} pal={pal} badge={badge} onChange={onChange} />
        ))}
      </Column>
    </Surface>
  );
}
