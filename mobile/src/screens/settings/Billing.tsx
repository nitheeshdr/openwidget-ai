import {
  AlertDialog,
  Button,
  Card,
  Column,
  FilledTonalButton,
  Icon,
  LazyColumn,
  LinearWavyProgressIndicator,
  ListItem,
  ModalBottomSheet,
  OutlinedCard,
  OutlinedTextField,
  Row,
  Spacer,
  Text,
  TextButton,
  useMaterialColors,
  useNativeState,
} from "@expo/ui/jetpack-compose";
import { clickable, fillMaxWidth, height, paddingAll, weight, width } from "@expo/ui/jetpack-compose/modifiers";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import { api } from "../../api";
import { track } from "../../analytics";
import { ICONS } from "../../icons";
import { BRAND } from "../../theme";
import { hasRazorpaySdk, payWithSdk, type NativeCheckout } from "../../razorpay";
import { useApp } from "../../state";
import type { Country, Quote } from "../../types";
import { Page, SectionTitle } from "./kit";

const SYMBOL: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£", AUD: "A$", CAD: "C$", SGD: "S$", AED: "AED " };

type Checkout = { kind: "subscription" } | { kind: "topup"; pack: "s" | "m" | "l" };

export default function Billing({ onBack }: { onBack: () => void }) {
  const colors = useMaterialColors();
  const { me, refreshMe, byok, saveByok, showToast, handleError } = useApp();
  const keyInput = useNativeState("");
  const [busy, setBusy] = useState<string | null>(null);
  const pricing = me?.pricing;
  const [country, setCountry] = useState<string>(me?.country ?? me?.quote?.country ?? "IN");
  const [quote, setQuote] = useState<Quote | undefined>(me?.quote);
  const [pickCountry, setPickCountry] = useState(false);
  const countries: Country[] = me?.countries ?? [];
  const currency = quote?.currency ?? pricing?.currency ?? "INR";
  const money = (n?: number) => (n === undefined ? "–" : `${SYMBOL[currency] ?? currency + " "}${n}`);
  const proPrice = quote?.pro ?? pricing?.plans.pro.price;
  const topupPrice = (p: "s" | "m" | "l") => quote?.topups[p] ?? pricing?.topups[p].price;

  // Prices follow the chosen country: the server converts to that country's currency.
  useEffect(() => {
    if (!me) return;
    let live = true;
    api<Quote>(`/api/billing/quote?country=${country}`)
      .then((q) => live && setQuote(q))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [country, me?.deviceId]);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const feat = pricing?.features ?? { subscription: true, topup: true, byok: true };
  const quota = pricing && me ? pricing.plans[me.plan].monthlyCredits : 1;

  const buy = async (id: string, body: Checkout) => {
    setBusy(id);
    track("checkout_start", { kind: body.kind });
    try {
      const native = hasRazorpaySdk();
      const r = await api<{ url?: string; fake?: boolean; checkout?: NativeCheckout }>("/api/billing/checkout", { body: { ...body, native, country } });
      if (r.checkout) {
        const out = await payWithSdk(r.checkout, BRAND);
        if (out === "paid") showToast(body.kind === "subscription" ? "You're on Pro" : "Credits added");
      } else if (r.url) await WebBrowser.openBrowserAsync(r.url);
      await refreshMe();
      setTimeout(() => void refreshMe(), 3000); // the webhook can land just after the browser closes
      if (r.fake) showToast("Test purchase applied (dev billing)");
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(null);
    }
  };

  const cancel = async () => {
    setConfirmCancel(false);
    setBusy("portal");
    try {
      await api("/api/billing/cancel", { method: "POST", body: {} });
      await refreshMe();
      showToast("Subscription will end after this billing period");
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(null);
    }
  };

  const saveKey = () => {
    const k = keyInput.value.trim();
    if (k.length < 20) return showToast("That doesn't look like an API key");
    void saveByok(k);
    keyInput.value = "";
    showToast("Key saved. AI now uses your key.");
  };

  const plan = (id: "free" | "pro") => {
    const p = pricing?.plans[id];
    const current = me?.plan === id;
    return (
      <Card
        modifiers={[weight(1)]}
        colors={{ containerColor: current ? colors.primaryContainer : colors.surfaceContainerHigh, contentColor: current ? colors.onPrimaryContainer : colors.onSurface }}>
        <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxWidth(), paddingAll(16)]}>
          <Text style={{ typography: "titleMedium", fontWeight: "800" }}>{p?.name ?? id}</Text>
          <Text style={{ typography: "headlineSmall", fontWeight: "800" }}>{p ? (p.price === 0 ? "Free" : `${money(id === "pro" ? proPrice : p.price)}/mo`) : "–"}</Text>
          <Text style={{ typography: "bodySmall" }}>{p ? `${p.monthlyCredits} credits` : ""}</Text>
          <Text style={{ typography: "bodySmall" }}>{p ? `${p.maxWidgets} widgets` : ""}</Text>
          {current ? (
            <Text color={colors.primary} style={{ typography: "labelLarge", fontWeight: "700" }}>
              Current plan
            </Text>
          ) : null}
        </Column>
      </Card>
    );
  };

  return (
    <Page title="Billing & plan" onBack={onBack}>
      <Card modifiers={[fillMaxWidth()]} colors={{ containerColor: colors.primaryContainer, contentColor: colors.onPrimaryContainer }}>
        <Column verticalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth(), paddingAll(20)]}>
          <Text color={colors.onPrimaryContainer} style={{ typography: "labelLarge" }}>
            {me ? `${pricing?.plans[me.plan].name} plan` : "Loading…"}
          </Text>
          {byok ? (
            <Text color={colors.onPrimaryContainer} style={{ typography: "headlineMedium", fontWeight: "800" }}>
              Unlimited · your key
            </Text>
          ) : (
            <>
              <Text color={colors.onPrimaryContainer} style={{ typography: "displaySmall", fontWeight: "800" }}>{`${me?.credits.total ?? "–"} credits`}</Text>
              <LinearWavyProgressIndicator
                progress={me ? Math.min(1, me.credits.monthly / quota) : 0}
                color={colors.primary}
                trackColor={colors.surface}
                modifiers={[fillMaxWidth()]}
              />
              <Text color={colors.onPrimaryContainer} style={{ typography: "bodySmall" }}>
                {me ? `${me.credits.monthly} monthly + ${me.credits.topup} top-up · resets ${new Date(me.credits.resetsAt).toLocaleDateString()}` : ""}
              </Text>
            </>
          )}
        </Column>
      </Card>

      {feat.subscription || feat.topup ? (
        <>
      <SectionTitle>Billing country</SectionTitle>
      <OutlinedCard modifiers={[fillMaxWidth(), clickable(() => setPickCountry(true))]}>
        <Column verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth(), paddingAll(16)]}>
          <Text style={{ typography: "titleMedium", fontWeight: "700" }}>{countries.find((c) => c.code === country)?.name ?? "India"}</Text>
          <Text color={colors.onSurfaceVariant} style={{ typography: "bodySmall" }}>{`Prices in ${currency}. Tap to change country. Cards from anywhere are accepted.`}</Text>
        </Column>
      </OutlinedCard>
        </>
      ) : null}
      {feat.subscription ? (
        <>
      <SectionTitle>Choose a plan</SectionTitle>
      <Row horizontalArrangement={{ spacedBy: 10 }} modifiers={[fillMaxWidth()]}>
        {plan("free")}
        {plan("pro")}
      </Row>
      {me?.plan === "pro" ? (
        <>
          <Text color={colors.onSurfaceVariant} style={{ typography: "bodyMedium" }}>
            {me.subscription?.cancelAtPeriodEnd
              ? `Ends ${me.subscription.currentPeriodEnd ? new Date(me.subscription.currentPeriodEnd).toLocaleDateString() : "soon"}`
              : me.subscription?.currentPeriodEnd
                ? `Renews ${new Date(me.subscription.currentPeriodEnd).toLocaleDateString()}`
                : "Pro active"}
          </Text>
          {me.subscription?.cancelAtPeriodEnd ? null : (
            <FilledTonalButton onClick={() => setConfirmCancel(true)} enabled={!!me.billingLive && busy !== "portal"} modifiers={[fillMaxWidth(), height(48)]}>
              <Text>{busy === "portal" ? "Working…" : "Cancel subscription"}</Text>
            </FilledTonalButton>
          )}
        </>
      ) : (
        <Button onClick={() => void buy("sub", { kind: "subscription" })} enabled={!!me && busy !== "sub"} modifiers={[fillMaxWidth(), height(48)]}>
          <Icon source={ICONS.workspacePremium} size={18} />
          <Spacer modifiers={[width(8)]} />
          <Text>{busy === "sub" ? "Opening…" : `Go Pro · ${money(proPrice)}/month`}</Text>
        </Button>
      )}
        </>
      ) : null}
      {feat.topup ? (
        <>
      <SectionTitle>Top up</SectionTitle>
      <Row horizontalArrangement={{ spacedBy: 10 }} modifiers={[fillMaxWidth()]}>
        {(["s", "m", "l"] as const).map((p) => (
          <Card key={p} modifiers={[weight(1), clickable(() => void buy(`t${p}`, { kind: "topup", pack: p }))]} colors={{ containerColor: colors.secondaryContainer, contentColor: colors.onSecondaryContainer }}>
            <Column horizontalAlignment="center" modifiers={[fillMaxWidth(), paddingAll(16)]}>
              <Text color={colors.onSecondaryContainer} style={{ typography: "headlineSmall", fontWeight: "800" }}>{`${pricing?.topups[p].credits ?? "–"}`}</Text>
              <Text color={colors.onSecondaryContainer} style={{ typography: "labelMedium" }}>
                {busy === `t${p}` ? "Opening…" : "credits"}
              </Text>
              <Text color={colors.onSecondaryContainer} style={{ typography: "titleMedium", fontWeight: "700" }}>{money(topupPrice(p))}</Text>
            </Column>
          </Card>
        ))}
      </Row>
        </>
      ) : null}
      {feat.byok ? (
        <>
      <SectionTitle>Your own API key</SectionTitle>
      <OutlinedCard modifiers={[fillMaxWidth()]}>
        <Column verticalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth(), paddingAll(16)]}>
          {byok ? (
            <TextButton onClick={() => void saveByok(null)} modifiers={[fillMaxWidth()]}>
              <Icon source={ICONS.key} size={18} tint={colors.error} />
              <Spacer modifiers={[width(8)]} />
              <Text color={colors.error}>{`Remove key (${byok.slice(0, 7)}…${byok.slice(-4)})`}</Text>
            </TextButton>
          ) : (
            <>
              <OutlinedTextField value={keyInput} singleLine visualTransformation="password" keyboardOptions={{ capitalization: "none", autoCorrectEnabled: false, imeAction: "done" }} modifiers={[fillMaxWidth()]}>
                <OutlinedTextField.Label>
                  <Text>API key</Text>
                </OutlinedTextField.Label>
              </OutlinedTextField>
              <FilledTonalButton onClick={saveKey} modifiers={[fillMaxWidth(), height(48)]}>
                <Icon source={ICONS.key} size={18} />
                <Spacer modifiers={[width(8)]} />
                <Text>Save key</Text>
              </FilledTonalButton>
            </>
          )}
        </Column>
      </OutlinedCard>
        </>
      ) : null}
      {pickCountry ? (
        <ModalBottomSheet onDismissRequest={() => setPickCountry(false)} skipPartiallyExpanded containerColor={colors.surfaceContainerLow}>
          <Column modifiers={[fillMaxWidth(), paddingAll(8)]}>
            <Text color={colors.onSurface} style={{ typography: "titleLarge", fontWeight: "800" }} modifiers={[paddingAll(8)]}>Select your country</Text>
            <LazyColumn modifiers={[fillMaxWidth(), height(420)]}>
              {countries.map((c) => (
                <ListItem
                  key={c.code}
                  modifiers={[clickable(() => { setCountry(c.code); setPickCountry(false); })]}
                  colors={{ containerColor: c.code === country ? colors.secondaryContainer : "#00000000" }}>
                  <ListItem.HeadlineContent>
                    <Text>{c.name}</Text>
                  </ListItem.HeadlineContent>
                  <ListItem.TrailingContent>
                    <Text color={colors.onSurfaceVariant}>{c.currency}</Text>
                  </ListItem.TrailingContent>
                </ListItem>
              ))}
            </LazyColumn>
          </Column>
        </ModalBottomSheet>
      ) : null}
      {confirmCancel ? (
        <AlertDialog onDismissRequest={() => setConfirmCancel(false)}>
          <AlertDialog.Title>
            <Text>Cancel Pro?</Text>
          </AlertDialog.Title>
          <AlertDialog.Text>
            <Text>Pro stays until the period ends.</Text>
          </AlertDialog.Text>
          <AlertDialog.ConfirmButton>
            <TextButton onClick={() => void cancel()}>
              <Text color={colors.error}>Cancel subscription</Text>
            </TextButton>
          </AlertDialog.ConfirmButton>
          <AlertDialog.DismissButton>
            <TextButton onClick={() => setConfirmCancel(false)}>
              <Text>Keep Pro</Text>
            </TextButton>
          </AlertDialog.DismissButton>
        </AlertDialog>
      ) : null}
    </Page>
  );
}
