import { BackHandler, Card, Column, Text, useMaterialColors } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, paddingAll } from "@expo/ui/jetpack-compose/modifiers";
import React, { useEffect, useState } from "react";
import { GITHUB_REPO } from "../config";
import { APP_VERSION } from "../github";
import { ICONS } from "../icons";
import { useApp, type SettingsPage } from "../state";
import { AppHost } from "../ui";
import About from "./settings/About";
import Appearance from "./settings/Appearance";
import Billing from "./settings/Billing";
import Privacy from "./settings/Privacy";
import Source from "./settings/Source";
import Updates from "./settings/Updates";
import { NavRow, Page, SectionTitle } from "./settings/kit";

function Content() {
  const colors = useMaterialColors();
  const { me, byok, update, themeMode, settingsTarget, openSettings, tab } = useApp();
  const [page, setPage] = useState<SettingsPage | null>(null);

  // Deep links from toasts ("Get credits", "See plans") land on a specific page.
  useEffect(() => {
    if (settingsTarget) {
      setPage(settingsTarget);
      openSettings(null);
    }
  }, [settingsTarget, openSettings]);

  const back = () => setPage(null);
  // Only intercept Back while this tab is visible and a sub-page is open.
  const handler = <BackHandler enabled={tab === 2 && page !== null} onBack={back} />;

  const sub = page === "billing" ? <Billing onBack={back} /> : page === "appearance" ? <Appearance onBack={back} /> : page === "source" ? <Source onBack={back} /> : page === "updates" ? <Updates onBack={back} /> : page === "privacy" ? <Privacy onBack={back} /> : page === "about" ? <About onBack={back} /> : null;
  if (sub)
    return (
      <>
        {handler}
        {sub}
      </>
    );

  const plan = me ? me.pricing.plans[me.plan].name : "…";
  return (
    <Page title="Settings">
      <Card modifiers={[fillMaxWidth()]} colors={{ containerColor: colors.primaryContainer, contentColor: colors.onPrimaryContainer }}>
        <Column verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth(), paddingAll(20)]}>
          <Text color={colors.onPrimaryContainer} style={{ typography: "labelLarge" }}>{`${plan} plan`}</Text>
          <Text color={colors.onPrimaryContainer} style={{ typography: "headlineLarge", fontWeight: "800" }}>
            {byok ? "Unlimited · your key" : `${me?.credits.total ?? "–"} credits`}
          </Text>
        </Column>
      </Card>

      <SectionTitle>Account</SectionTitle>
      <NavRow icon={ICONS.creditCard} title="Billing & plan" subtitle="Subscription, top-ups, or bring your own key" onClick={() => setPage("billing")} />

      <SectionTitle>Personalize</SectionTitle>
      <NavRow icon={ICONS.palette} title="Appearance" subtitle={`${themeMode === "system" ? "Auto" : themeMode === "dark" ? "Dark" : "Light"} · color & contrast`} onClick={() => setPage("appearance")} />

      <SectionTitle>Open source</SectionTitle>
      <NavRow icon={ICONS.code} title="Source code & GitHub" subtitle={`${GITHUB_REPO} · star the project`} onClick={() => setPage("source")} />
      <NavRow icon={ICONS.update} title="Updates" subtitle={update ? `Version ${update.version} available` : `Version ${APP_VERSION} · from GitHub releases`} badge={update ? "NEW" : undefined} onClick={() => setPage("updates")} />

      <SectionTitle>More</SectionTitle>
      <NavRow icon={ICONS.shield} title="Privacy & data" subtitle="Analytics, export, delete" onClick={() => setPage("privacy")} />
      <NavRow icon={ICONS.info} title="About" onClick={() => setPage("about")} />
    </Page>
  );
}

export default function Settings() {
  return (
    <AppHost style={{ flex: 1 }}>
      <Content />
    </AppHost>
  );
}
