import { Button, Card, Column, FilledTonalButton, Icon, OutlinedButton, Row, Spacer, Text, useMaterialColors } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, height, paddingAll, weight, width } from "@expo/ui/jetpack-compose/modifiers";
import * as WebBrowser from "expo-web-browser";
import React, { useCallback, useEffect, useState } from "react";
import { GITHUB_ISSUES_URL, GITHUB_RELEASES_URL, GITHUB_REPO, GITHUB_URL, LICENSE_URL } from "../../config";
import { compactNumber, fetchRepo, type RepoInfo } from "../../github";
import { ICONS } from "../../icons";
import { Page, NavRow, SectionTitle } from "./kit";

const open = (url: string) => void WebBrowser.openBrowserAsync(url);

function Stat({ label, value }: { label: string; value: string }) {
  const colors = useMaterialColors();
  return (
    <Column horizontalAlignment="center" modifiers={[weight(1)]}>
      <Text color={colors.onSecondaryContainer} style={{ typography: "headlineSmall", fontWeight: "800" }}>
        {value}
      </Text>
      <Text color={colors.onSecondaryContainer} style={{ typography: "labelMedium" }}>
        {label}
      </Text>
    </Column>
  );
}

export default function Source({ onBack }: { onBack: () => void }) {
  const colors = useMaterialColors();
  const [repo, setRepo] = useState<RepoInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    fetchRepo().then(setRepo).catch((e) => setError(e instanceof Error ? e.message : "Couldn't reach GitHub"));
  }, []);
  useEffect(load, [load]);

  return (
    <Page title="Source code" onBack={onBack}>
      <Card modifiers={[fillMaxWidth()]} colors={{ containerColor: colors.secondaryContainer, contentColor: colors.onSecondaryContainer }}>
        <Column verticalArrangement={{ spacedBy: 12 }} modifiers={[fillMaxWidth(), paddingAll(20)]}>
          <Text color={colors.onSecondaryContainer} style={{ typography: "titleLarge", fontWeight: "800" }}>
            {GITHUB_REPO}
          </Text>
          <Text color={colors.onSecondaryContainer} style={{ typography: "bodyMedium" }}>
            {error ?? repo?.description ?? "Open source. Read the code, file issues, send pull requests."}
          </Text>
          <Row modifiers={[fillMaxWidth()]}>
            <Stat label="stars" value={repo ? compactNumber(repo.stars) : "–"} />
            <Stat label="forks" value={repo ? compactNumber(repo.forks) : "–"} />
            <Stat label="open issues" value={repo ? compactNumber(repo.issues) : "–"} />
          </Row>
        </Column>
      </Card>

      <Button onClick={() => open(GITHUB_URL)} modifiers={[fillMaxWidth(), height(52)]}>
        <Icon source={ICONS.star} size={20} />
        <Spacer modifiers={[width(8)]} />
        <Text>Star on GitHub</Text>
      </Button>
      <Text color={colors.onSurfaceVariant} style={{ typography: "bodySmall" }}>
        Starring needs your GitHub account, so it opens the repository page in the browser. Tap Star there. The count above refreshes when you come back.
      </Text>
      {error ? (
        <OutlinedButton onClick={load} modifiers={[fillMaxWidth()]}>
          <Text>Retry loading stats</Text>
        </OutlinedButton>
      ) : (
        <FilledTonalButton onClick={load} modifiers={[fillMaxWidth()]}>
          <Icon source={ICONS.sync} size={18} />
          <Spacer modifiers={[width(8)]} />
          <Text>Refresh stars</Text>
        </FilledTonalButton>
      )}

      <SectionTitle>Links</SectionTitle>
      <NavRow icon={ICONS.code} title="View source code" subtitle={GITHUB_URL.replace("https://", "")} onClick={() => open(GITHUB_URL)} external />
      <NavRow icon={ICONS.receiptLong} title="Releases & changelog" onClick={() => open(GITHUB_RELEASES_URL)} external />
      <NavRow icon={ICONS.info} title="Report a bug or request a feature" onClick={() => open(GITHUB_ISSUES_URL)} external />
      <NavRow icon={ICONS.shield} title="License" subtitle={repo?.license ?? undefined} onClick={() => open(LICENSE_URL)} external />
    </Page>
  );
}
