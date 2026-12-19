import { AlertDialog, Icon, ListItem, Switch, Text, TextButton, useMaterialColors } from "@expo/ui/jetpack-compose";
import { clickable } from "@expo/ui/jetpack-compose/modifiers";
import React, { useState } from "react";
import { Share } from "react-native";
import { api } from "../../api";
import { ICONS } from "../../icons";
import { useApp } from "../../state";
import { Page } from "./kit";

export default function Privacy({ onBack }: { onBack: () => void }) {
  const colors = useMaterialColors();
  const { analytics, setAnalytics, widgets, resetAll, handleError } = useApp();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <Page title="Privacy & data" onBack={onBack}>
      <ListItem>
        <ListItem.HeadlineContent>
          <Text>Anonymous usage analytics</Text>
        </ListItem.HeadlineContent>
        <ListItem.SupportingContent>
          <Text>Helps improve the app. No personal data, no ads.</Text>
        </ListItem.SupportingContent>
        <ListItem.TrailingContent>
          <Switch value={analytics} onCheckedChange={setAnalytics} />
        </ListItem.TrailingContent>
      </ListItem>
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
        <ListItem.SupportingContent>
          <Text>Removes widgets, chat and your anonymous ID from this device and our servers.</Text>
        </ListItem.SupportingContent>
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
            <Text>This permanently deletes your widgets, chat history and device record, and cancels any active subscription. It can't be undone.</Text>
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
