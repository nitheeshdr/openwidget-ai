"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, Empty, Header, Pill, SYM, Stat, day, money, when, type Api } from "./kit";

type Pricing = {
  currency: string;
  plans: { free: { monthlyCredits: number; maxWidgets: number }; pro: { monthlyCredits: number; maxWidgets: number; price: number } };
  topups: Record<"s" | "m" | "l", { credits: number; price: number }>;
  costs: { chat: number; widget: number };
  features: { subscription: boolean; topup: boolean; byok: boolean };
};
const FEATURE_LABEL = { subscription: "Subscription", topup: "Top-ups", byok: "Bring your own key" } as const;
const FEATURE_HINT = { subscription: "Show the Pro plan and let people subscribe.", topup: "Show credit packs people can buy.", byok: "Let people use their own API key instead of credits." } as const;
const TABS = [["subs", "Subscriptions"], ["pay", "Payments"], ["price", "Pricing"], ["rzp", "Razorpay"]] as const;

export default function Billing({ api }: { api: Api }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("subs");
  const [data, setData] = useState<any>(null);
  const [draft, setDraft] = useState<Pricing | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const j = await api("/api/admin/billing");
      setData(j);
      setDraft(j.pricing);
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  }, [api]);
  useEffect(() => void load(), [load]);

  const cancel = async (id: string) => {
    if (!confirm("Cancel this subscription now?")) return;
    try {
      await api(`/api/admin/devices/${id}`, { method: "POST", body: JSON.stringify({ action: "revoke_pro" }) });
      setMsg({ ok: true, text: "Subscription cancelled" });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };
  const flip = async (k: keyof Pricing["features"]) => {
    if (!data) return;
    const next = !data.pricing.features[k];
    try {
      await api("/api/admin/billing/pricing", { method: "POST", body: JSON.stringify({ features: { [k]: next } }) });
      setMsg({ ok: true, text: `${FEATURE_LABEL[k]} turned ${next ? "on" : "off"}. The app picks it up on next refresh.` });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };
  const save = async () => {
    if (!draft) return;
    try {
      await api("/api/admin/billing/pricing", { method: "POST", body: JSON.stringify({ plans: draft.plans, topups: draft.topups, costs: draft.costs }) });
      setMsg({ ok: true, text: "Saved. New purchases use these prices." });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  const cur = data?.pricing?.currency ?? "INR";
  const c = SYM[cur] ?? "";
  const num = (v: string) => (v === "" ? 0 : Number(v));
  const r = data?.razorpay;

  return (
    <>
      <Header title="Billing" sub="Subscriptions, payments and pricing" />
      <div className="ad-tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setMsg(null); }}>{label}</button>
        ))}
      </div>
      {msg ? <div className={msg.ok ? "ad-ok" : "ad-err"}>{msg.text}</div> : null}
      {!data || !draft ? <p className="ad-none">Loading…</p> : (
        <>
          {tab === "subs" && (
            <>
              <div className="ad-grid">
                <Stat label="Monthly recurring" value={money(data.mrr, cur)} />
                <Stat label="Active Pro" value={data.subscribers.filter((s: any) => s.plan === "pro").length} />
                {data.totals.map((t: any) => <Stat key={t._id} label={`${t._id} · 30 days (${t.n})`} value={money(t.amount, cur)} />)}
              </div>
              <Card>
                <div className="ad-scroll">
                  <table className="ad-tbl">
                    <thead><tr><th>Device</th><th>Plan</th><th>Status</th><th>Renews or ends</th><th>Razorpay ID</th><th /></tr></thead>
                    <tbody>
                      {data.subscribers.map((d: any) => (
                        <tr key={d._id}>
                          <td className="ad-mono">{d._id.slice(0, 8)}…</td>
                          <td><Pill tone={d.plan === "pro" ? "ok" : undefined}>{d.plan}</Pill></td>
                          <td>{d.subscription?.status ?? "–"}{d.subscription?.cancelAtPeriodEnd ? " · cancels at period end" : ""}</td>
                          <td>{day(d.subscription?.currentPeriodEnd)}</td>
                          <td className="ad-mono">{d.subscription?.razorpaySubscriptionId ?? "–"}</td>
                          <td style={{ textAlign: "right" }}>{d.plan === "pro" ? <button className="ad-b dng" onClick={() => cancel(d._id)}>Cancel now</button> : null}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!data.subscribers.length ? <Empty>No subscriptions yet.</Empty> : null}
              </Card>
            </>
          )}

          {tab === "pay" && (
            <Card>
              <div className="ad-scroll">
                <table className="ad-tbl">
                  <thead><tr><th>When</th><th>Type</th><th>Amount</th><th>Credits</th><th>Device</th><th>Payment ID</th></tr></thead>
                  <tbody>
                    {data.payments.map((p: any) => (
                      <tr key={p._id}>
                        <td>{when(p.ts)}</td><td>{p.kind}</td><td>{money(p.amount ?? p.amountUsd, p.currency ?? "USD")}</td><td>{p.credits ?? "–"}</td>
                        <td className="ad-mono">{p.deviceId.slice(0, 8)}…</td><td className="ad-mono">{p._id}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!data.payments.length ? <Empty>No payments yet.</Empty> : null}
            </Card>
          )}

          {tab === "price" && (
            <Card title="Ways to pay for AI">
              <div className="ad-sws">
                {(["subscription", "topup", "byok"] as const).map((k) => (
                  <label key={k} className="ad-swrow">
                    <span><b>{FEATURE_LABEL[k]}</b><small>{FEATURE_HINT[k]}</small></span>
                    <button type="button" role="switch" aria-checked={data.pricing.features[k]} aria-label={FEATURE_LABEL[k]} className={`ad-sw${data.pricing.features[k] ? " on" : ""}`} onClick={() => void flip(k)} />
                  </label>
                ))}
              </div>
            </Card>
          )}

          {tab === "price" && (
            <Card title={`Plans, top-ups and costs (${cur})`}>
              <div style={{ display: "grid", gap: 14, fontSize: 13.5 }}>
                <div className="ad-row">Free <input className="ad-in num" type="number" value={draft.plans.free.monthlyCredits} onChange={(e) => setDraft({ ...draft, plans: { ...draft.plans, free: { ...draft.plans.free, monthlyCredits: num(e.target.value) } } })} /> credits per month <input className="ad-in num" type="number" value={draft.plans.free.maxWidgets} onChange={(e) => setDraft({ ...draft, plans: { ...draft.plans, free: { ...draft.plans.free, maxWidgets: num(e.target.value) } } })} /> widgets</div>
                <div className="ad-row">Pro {c}<input className="ad-in num" type="number" value={draft.plans.pro.price} onChange={(e) => setDraft({ ...draft, plans: { ...draft.plans, pro: { ...draft.plans.pro, price: num(e.target.value) } } })} /> per month <input className="ad-in num" type="number" value={draft.plans.pro.monthlyCredits} onChange={(e) => setDraft({ ...draft, plans: { ...draft.plans, pro: { ...draft.plans.pro, monthlyCredits: num(e.target.value) } } })} /> credits <input className="ad-in num" type="number" value={draft.plans.pro.maxWidgets} onChange={(e) => setDraft({ ...draft, plans: { ...draft.plans, pro: { ...draft.plans.pro, maxWidgets: num(e.target.value) } } })} /> widgets</div>
                {(["s", "m", "l"] as const).map((k) => (
                  <div key={k} className="ad-row">Top-up {k.toUpperCase()} <input className="ad-in num" type="number" value={draft.topups[k].credits} onChange={(e) => setDraft({ ...draft, topups: { ...draft.topups, [k]: { ...draft.topups[k], credits: num(e.target.value) } } })} /> credits for {c}<input className="ad-in num" type="number" value={draft.topups[k].price} onChange={(e) => setDraft({ ...draft, topups: { ...draft.topups, [k]: { ...draft.topups[k], price: num(e.target.value) } } })} /></div>
                ))}
                <div className="ad-row">Chat costs <input className="ad-in num" type="number" value={draft.costs.chat} onChange={(e) => setDraft({ ...draft, costs: { ...draft.costs, chat: num(e.target.value) } })} /> credits, widget <input className="ad-in num" type="number" value={draft.costs.widget} onChange={(e) => setDraft({ ...draft, costs: { ...draft.costs, widget: num(e.target.value) } })} /></div>
              </div>
              <div className="ad-row" style={{ marginTop: 16 }}>
                <button className="ad-b pri" onClick={save}>Save pricing</button>
                <button className="ad-b sec" onClick={() => setDraft(data.pricing)}>Reset</button>
              </div>
              <p className="ad-none">A new Pro price creates a new Razorpay plan. Current subscribers keep their price.</p>
            </Card>
          )}

          {tab === "rzp" && r && (
            <Card title="Connection">
              <div className="ad-row" style={{ marginBottom: 14 }}>
                <Pill tone={r.configured ? "ok" : "bad"}>{r.configured ? `Connected · ${r.mode}` : "Keys missing"}</Pill>
                <Pill tone={r.webhookSecretSet ? "ok" : "bad"}>{r.webhookSecretSet ? "Webhook secret set" : "Webhook secret missing"}</Pill>
                {r.fakeBilling && !r.configured ? <Pill>Dev billing on</Pill> : null}
              </div>
              <div className="ad-kv">
                <span>Key ID</span><span className="ad-mono">{r.keyId ?? "not set"}</span>
                <span>Webhook URL</span><span className="ad-mono">{r.webhookUrl}</span>
                <span>Currency</span><span>{cur}</span>
              </div>
              <p className="ad-none">Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET in backend/.env. In the Razorpay dashboard add the webhook URL with events payment_link.paid, subscription.activated, subscription.charged, subscription.cancelled, subscription.completed and subscription.halted.</p>
            </Card>
          )}
        </>
      )}
    </>
  );
}
