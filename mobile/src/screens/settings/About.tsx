import { Card, Column, Icon, ListItem, Text, useMaterialColors } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, paddingAll } from "@expo/ui/jetpack-compose/modifiers";
import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";
import React from "react";
import { API_URL } from "../../api";
import { GITHUB_ISSUES_URL, GITHUB_URL, LICENSE_URL } from "../../config";
import { APP_VERSION } from "../../github";
import { ICONS } from "../../icons";
import { useApp } from "../../state";
import { NavRow, Page, SectionTitle } from "./kit";

const open = (url: string) => void WebBrowser.openBrowserAsync(url);

function Info({ label, value }: { label: string; value: string }) {
  return (
    <ListItem>
      <ListItem.OverlineContent>
        <Text>{label}</Text>
      </ListItem.OverlineContent>
      <ListItem.HeadlineContent>
        <Text>{value}</Text>
      </ListItem.HeadlineContent>
    </ListItem>
  );
}

export default function About({ onBack }: { onBack: () => void }) {
  const colors = useMaterialColors();
  const { me, widgets } = useApp();
  const android = Constants.expoConfig?.android;
  return (
    <Page title="About" onBack={onBack}>
      <Card modifiers={[fillMaxWidth()]} colors={{ containerColor: colors.primaryContainer, contentColor: colors.onPrimaryContainer }}>
        <Column verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth(), paddingAll(20)]}>
          <Text color={colors.onPrimaryContainer} style={{ typography: "headlineMedium", fontWeight: "800" }}>
            OpenWidget AI
          </Text>
          <Text color={colors.onPrimaryContainer} style={{ typography: "bodyMedium" }}>
            Describe a widget and the AI builds it. Open source, no login.
          </Text>
          <Text color={colors.onPrimaryContainer} style={{ typography: "titleMedium", fontWeight: "700" }}>{`Version ${APP_VERSION}`}</Text>
        </Column>
      </Card>

      <SectionTitle>App</SectionTitle>
      <Info label="Version" value={`${APP_VERSION} (build ${android?.versionCode ?? 1})`} />
      <Info label="Package" value={android?.package ?? "com.setupsworks.openwidget"} />
      <Info label="Widgets on this device" value={String(widgets.length)} />
      <Info label="Server" value={API_URL} />
      <Info label="Device ID" value={me?.deviceId.slice(0, 8) ?? "–"} />

      <SectionTitle>Project</SectionTitle>
      <NavRow icon={ICONS.code} title="Source code" subtitle={GITHUB_URL.replace("https://", "")} onClick={() => open(GITHUB_URL)} external />
      <NavRow icon={ICONS.info} title="Report an issue" onClick={() => open(GITHUB_ISSUES_URL)} external />
      <NavRow icon={ICONS.shield} title="License" onClick={() => open(LICENSE_URL)} external />

      <Text color={colors.onSurfaceVariant} style={{ typography: "bodySmall" }}>
        No login: your plan and credits belong to this device's anonymous ID, so reinstalling the app starts fresh. Made by Setups Works.
      </Text>
    </Page>
  );
}
