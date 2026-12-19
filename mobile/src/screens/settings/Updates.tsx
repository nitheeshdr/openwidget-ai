import { Button, Card, Column, FilledTonalButton, Icon, ListItem, OutlinedCard, Spacer, Switch, Text, useMaterialColors } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, height, paddingAll, width } from "@expo/ui/jetpack-compose/modifiers";
import * as WebBrowser from "expo-web-browser";
import React, { useState } from "react";
import { GITHUB_RELEASES_URL } from "../../config";
import { APP_VERSION } from "../../github";
import { ICONS } from "../../icons";
import { useApp } from "../../state";
import { Page, SectionTitle } from "./kit";

export default function Updates({ onBack }: { onBack: () => void }) {
  const colors = useMaterialColors();
  const { update, checkUpdate, autoUpdate, setAutoUpdate, showToast } = useApp();
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  const check = async () => {
    setChecking(true);
    try {
      const r = await checkUpdate();
      setCheckedAt(new Date());
      if (!r) showToast("You're on the latest version");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Couldn't check for updates");
    } finally {
      setChecking(false);
    }
  };

  return (
    <Page title="Updates" onBack={onBack}>
      <Card modifiers={[fillMaxWidth()]} colors={{ containerColor: update ? colors.tertiaryContainer : colors.primaryContainer, contentColor: update ? colors.onTertiaryContainer : colors.onPrimaryContainer }}>
        <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxWidth(), paddingAll(20)]}>
          <Text style={{ typography: "labelLarge" }}>{update ? "Update available" : "Installed version"}</Text>
          <Text style={{ typography: "displaySmall", fontWeight: "800" }}>{update ? update.version : APP_VERSION}</Text>
          <Text style={{ typography: "bodyMedium" }}>
            {update ? `You have ${APP_VERSION}. Released ${new Date(update.publishedAt).toLocaleDateString()}.` : checkedAt ? `Up to date · checked ${checkedAt.toLocaleTimeString()}` : "Checks GitHub releases for a newer build."}
          </Text>
        </Column>
      </Card>

      {update ? (
        <>
          {update.notes ? (
            <OutlinedCard modifiers={[fillMaxWidth()]}>
              <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxWidth(), paddingAll(16)]}>
                <Text style={{ typography: "titleMedium", fontWeight: "700" }}>{update.name}</Text>
                <Text color={colors.onSurfaceVariant}>{update.notes.slice(0, 600)}</Text>
              </Column>
            </OutlinedCard>
          ) : null}
          <Button onClick={() => void WebBrowser.openBrowserAsync(update.apkUrl ?? update.url)} modifiers={[fillMaxWidth(), height(52)]}>
            <Icon source={ICONS.download} size={20} />
            <Spacer modifiers={[width(8)]} />
            <Text>{update.apkUrl ? "Download & install" : "Open release"}</Text>
          </Button>
          <Text color={colors.onSurfaceVariant} style={{ typography: "bodySmall" }}>
            Android asks you to confirm the install; your widgets and settings are kept.
          </Text>
        </>
      ) : (
        <FilledTonalButton onClick={() => void check()} enabled={!checking} modifiers={[fillMaxWidth(), height(52)]}>
          <Icon source={ICONS.sync} size={20} />
          <Spacer modifiers={[width(8)]} />
          <Text>{checking ? "Checking…" : "Check for updates"}</Text>
        </FilledTonalButton>
      )}

      <SectionTitle>Automatic updates</SectionTitle>
      <ListItem>
        <ListItem.HeadlineContent>
          <Text>Check on app start</Text>
        </ListItem.HeadlineContent>
        <ListItem.SupportingContent>
          <Text>Looks at the latest GitHub release and offers it as a notification. Nothing installs without your OK.</Text>
        </ListItem.SupportingContent>
        <ListItem.TrailingContent>
          <Switch value={autoUpdate} onCheckedChange={setAutoUpdate} />
        </ListItem.TrailingContent>
      </ListItem>
      <FilledTonalButton onClick={() => void WebBrowser.openBrowserAsync(GITHUB_RELEASES_URL)} modifiers={[fillMaxWidth()]}>
        <Text>All releases</Text>
      </FilledTonalButton>
    </Page>
  );
}
