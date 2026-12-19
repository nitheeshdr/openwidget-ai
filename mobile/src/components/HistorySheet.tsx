import { Column, Icon, IconButton, LazyColumn, ListItem, ModalBottomSheet, Row, Text, TextButton, useMaterialColors } from "@expo/ui/jetpack-compose";
import { clickable, fillMaxWidth, height, padding } from "@expo/ui/jetpack-compose/modifiers";
import React from "react";
import { ICONS } from "../icons";
import type { HistoryItem } from "../types";

function ago(ts: number) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 8 ? `${d} d ago` : new Date(ts).toLocaleDateString();
}

/** Saved chats or builds: tap to reopen, bin to delete. Rendered inside a Compose host. */
export function HistorySheet({
  title,
  items,
  activeId,
  onOpen,
  onDelete,
  onClear,
  onClose,
}: {
  title: string;
  items: HistoryItem[];
  activeId: string | null;
  onOpen: (h: HistoryItem) => void;
  onDelete: (h: HistoryItem) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const colors = useMaterialColors();
  return (
    <ModalBottomSheet onDismissRequest={onClose} skipPartiallyExpanded containerColor={colors.surfaceContainerLow}>
      <Column modifiers={[fillMaxWidth(), padding(8, 0, 8, 16)]}>
        <Row verticalAlignment="center" modifiers={[fillMaxWidth(), padding(8, 0, 0, 4)]}>
          <Text color={colors.onSurface} style={{ typography: "titleLarge", fontWeight: "800" }}>{title}</Text>
        </Row>
        {items.length === 0 ? (
          <Text color={colors.onSurfaceVariant} modifiers={[padding(8, 12, 8, 24)]}>Nothing here yet. Your conversations are saved on this device.</Text>
        ) : (
          <>
            <LazyColumn modifiers={[fillMaxWidth(), height(Math.min(items.length * 76, 380))]}>
              {items.map((h) => (
                <ListItem key={h.id} modifiers={[clickable(() => onOpen(h))]} colors={{ containerColor: h.id === activeId ? colors.secondaryContainer : "#00000000" }}>
                  <ListItem.HeadlineContent>
                    <Text maxLines={1} overflow="ellipsis">{h.title}</Text>
                  </ListItem.HeadlineContent>
                  <ListItem.SupportingContent>
                    <Text color={colors.onSurfaceVariant}>{ago(h.ts)}</Text>
                  </ListItem.SupportingContent>
                  <ListItem.TrailingContent>
                    <IconButton onClick={() => onDelete(h)}>
                      <Icon source={ICONS.delete} tint={colors.onSurfaceVariant} contentDescription={`Delete ${h.title}`} />
                    </IconButton>
                  </ListItem.TrailingContent>
                </ListItem>
              ))}
            </LazyColumn>
            <TextButton onClick={onClear} modifiers={[fillMaxWidth()]}>
              <Icon source={ICONS.deleteSweep} size={20} tint={colors.error} />
              <Text color={colors.error}>  Delete all</Text>
            </TextButton>
          </>
        )}
      </Column>
    </ModalBottomSheet>
  );
}
