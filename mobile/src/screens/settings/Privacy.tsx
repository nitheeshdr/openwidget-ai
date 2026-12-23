import { AlertDialog, Icon, ListItem, Switch, Text, TextButton, useMaterialColors } from "@expo/ui/jetpack-compose";
import { clickable } from "@expo/ui/jetpack-compose/modifiers";
import React, { useState } from "react";
import { Share } from "react-native";
import { useAds } from "../../ads/AdsProvider";
import { api } from "../../api";
import { ICONS } from "../../icons";
import { useApp } from "../../state";
import { Page } from "./kit";

export default function Privacy({ onBack }: { onBack: () => void }) {
  const colors = useMaterialColors();
  const { analytics, setAnalytics, widgets, resetAll, handleError } = useApp();
  const { openPrivacyOptions } = useAds();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <Page title="Privacy & data" onBack={onBack}>
      <ListItem>
        <ListItem.HeadlineContent>
          <Text>Usage analytics</Text>
        </ListItem.HeadlineContent>
        <ListItem.TrailingContent>
          <Switch value={analytics} onCheckedChange={setAnalytics} />
        </ListItem.TrailingContent>
      </ListItem>
      {openPrivacyOptions ? (
        <ListItem modifiers={[clickable(() => void openPrivacyOptions().catch(handleError))]}>
          <ListItem.HeadlineContent>
            <Text>Ad privacy choices</Text>
          </ListItem.HeadlineContent>
          <ListItem.LeadingContent>
            <Icon source={ICONS.shield} />
          </ListItem.LeadingContent>
        </ListItem>
      ) : null}
      <ListItem modifiers={[clickable(() => void Share.share({ title: "My widgets", message: JSON.stringify(widgets.map((w) => w.spec), null, 2) }))]}>
        <ListItem.HeadlineContent>
          <Text>Export my widgets</Text>
        </ListItem.HeadlineContent>
        <ListItem.LeadingContent>
          <Icon source={ICONS.share} />
        </ListItem.LeadingContent>
      </ListItem>
      <ListItem modifiers={[clickable(() => setConfirmDelete(true))]}>
        <ListItem.HeadlineContent>
          <Text color={colors.error}>Delete all my data</Text>
        </ListItem.HeadlineContent>
        <ListItem.LeadingContent>
          <Icon source={ICONS.deleteForever} tint={colors.error} />
        </ListItem.LeadingContent>
      </ListItem>

      {confirmDelete ? (
        <AlertDialog onDismissRequest={() => setConfirmDelete(false)}>
          <AlertDialog.Icon>
            <Icon source={ICONS.deleteForever} tint={colors.error} />
          </AlertDialog.Icon>
          <AlertDialog.Title>
            <Text>Delete everything?</Text>
          </AlertDialog.Title>
          <AlertDialog.Text>
            <Text>Widgets, chat and your device record are removed. This can't be undone.</Text>
          </AlertDialog.Text>
          <AlertDialog.ConfirmButton>
            <TextButton
              onClick={async () => {
                setConfirmDelete(false);
                try {
                  await api("/api/me", { method: "DELETE" });
                } catch (e) {
                  handleError(e);
                  return;
                }
                await resetAll();
              }}>
              <Text color={colors.error}>Delete</Text>
            </TextButton>
          </AlertDialog.ConfirmButton>
          <AlertDialog.DismissButton>
            <TextButton onClick={() => setConfirmDelete(false)}>
              <Text>Cancel</Text>
            </TextButton>
          </AlertDialog.DismissButton>
        </AlertDialog>
      ) : null}
    </Page>
  );
}
