import { Box, Card, Column, Icon, IconButton, ListItem, Surface, Text, TopAppBar, useMaterialColors } from "@expo/ui/jetpack-compose";
import { Shapes, align, background, clickable, clip, fillMaxSize, fillMaxWidth, paddingAll, size, weight } from "@expo/ui/jetpack-compose/modifiers";
import { LazyColumn } from "@expo/ui/jetpack-compose";
import React from "react";
import { ICONS } from "../../icons";

type IconSource = (typeof ICONS)[keyof typeof ICONS];

/** A Settings sub-page: Material 3 top app bar with a back arrow over a scrolling list. */
export function Page({ title, onBack, children }: { title: string; onBack?: () => void; children: React.ReactNode }) {
  return (
    <Surface modifiers={[fillMaxSize()]}>
      <Column modifiers={[fillMaxSize()]}>
        <TopAppBar>
          {onBack ? (
            <TopAppBar.NavigationIcon>
              <IconButton onClick={onBack}>
                <Icon source={ICONS.arrowBack} />
              </IconButton>
            </TopAppBar.NavigationIcon>
          ) : null}
          <TopAppBar.Title>
            <Text style={{ typography: onBack ? "titleLarge" : "headlineMedium", fontWeight: "800" }}>{title}</Text>
          </TopAppBar.Title>
        </TopAppBar>
        <LazyColumn modifiers={[fillMaxWidth(), weight(1)]} verticalArrangement={{ spacedBy: 12 }} contentPadding={{ start: 16, end: 16, top: 8, bottom: 130 }}>
          {children}
        </LazyColumn>
      </Column>
    </Surface>
  );
}

export function SectionTitle({ children }: { children: string }) {
  const colors = useMaterialColors();
  return (
    <Text color={colors.primary} style={{ typography: "titleSmall", fontWeight: "700" }}>
      {children}
    </Text>
  );
}

/** A tappable row that opens another page or an external link. */
export function NavRow({
  icon,
  title,
  subtitle,
  onClick,
  external,
  badge,
}: {
  icon: IconSource;
  title: string;
  subtitle?: string;
  onClick: () => void;
  external?: boolean;
  badge?: string;
}) {
  const colors = useMaterialColors();
  return (
    <Card border={{ width: 1, color: colors.outlineVariant }} modifiers={[fillMaxWidth(), clickable(onClick)]} colors={{ containerColor: colors.surfaceContainer, contentColor: colors.onSurface }}>
      <ListItem colors={{ containerColor: colors.surfaceContainer }}>
        <ListItem.LeadingContent>
          {/* Material 3 Expressive shape tile, in paper-and-ink colors */}
          <Box modifiers={[size(40, 40), clip(Shapes.Material.Cookie9Sided), background(colors.primaryContainer)]}>
            <Box modifiers={[align("center")]}>
              <Icon source={icon} tint={colors.onPrimaryContainer} size={22} />
            </Box>
          </Box>
        </ListItem.LeadingContent>
        <ListItem.HeadlineContent>
          <Text style={{ fontWeight: "600" }}>{title}</Text>
        </ListItem.HeadlineContent>
        {subtitle ? (
          <ListItem.SupportingContent>
            <Text color={colors.onSurfaceVariant}>{subtitle}</Text>
          </ListItem.SupportingContent>
        ) : null}
        <ListItem.TrailingContent>
          {badge ? (
            <Text color={colors.primary} style={{ typography: "labelMedium", fontWeight: "700" }}>
              {badge}
            </Text>
          ) : (
            <Icon source={external ? ICONS.openInNew : ICONS.chevronRight} tint={colors.onSurfaceVariant} size={20} />
          )}
        </ListItem.TrailingContent>
      </ListItem>
    </Card>
  );
}

export { paddingAll };
