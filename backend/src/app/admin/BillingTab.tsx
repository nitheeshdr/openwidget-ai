"use client";

import { useCallback, useEffect, useState } from "react";

type Api = (path: string, init?: RequestInit) => Promise<any>;
const card: React.CSSProperties = { background: "var(--raised)", borderRadius: 12, padding: 20, border: "1px solid var(--line)" };
const btn: React.CSSProperties = { border: 0, borderRadius: 8, padding: "7px 14px", fontWeight: 500, background: "var(--ink)", color: "var(--raised)", cursor: "pointer" };
const ghost: React.CSSProperties = { ...btn, background: "var(--paper)", color: "var(--ink)", border: "1px solid var(--line-2)" };
const input: React.CSSProperties = { padding: 8, borderRadius: 8, border: "1px solid var(--line-2)", background: "var(--paper)", width: 90 };
const sym: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

interface Pricing {
  currency: string;
  plans: { free: { monthlyCredits: number; maxWidgets: number }; pro: { monthlyCredits: number; maxWidgets: number; price: number } };
  topups: Record<"s" | "m" | "l", { credits: number; price: number }>;
  costs: { chat: number; widget: number };
}

function Pill({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <span style={{ background: ok ? "var(--success-bg)" : "var(--critical-bg)", color: ok ? "var(--success)" : "var(--critical)", borderRadius: 6, padding: "2px 8px", fontSize: 12, fontWeight: 500 }}>{children}</span>;
}

export default function BillingTab({ api }: { api: Api }) {
  const [data, setData] = useState<any>(null);
  const [draft, setDraft] = useState<Pricing | null>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const j = await api("/api/admin/billing");
      setData(j);
      setDraft(j.pricing);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }, [api]);
  useEffect(() => void load(), [load]);

  if (!data || !draft) return <p>{msg || "Loading…"}</p>;
  const c = sym[data.pricing.currency] ?? data.pricing.currency + " ";
  const r = data.razorpay;

  const num = (v: string) => (v === "" ? 0 : Number(v));
  const save = async () => {
    try {
      await api("/api/admin/billing/pricing", { method: "POST", body: JSON.stringify({ plans: draft.plans, topups: draft.topups, costs: draft.costs }) });
      setMsg("Saved. New purchases use these prices.");
      await load();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  const revoke = async (id: string) => {
    if (!confirm("Cancel this subscription now?")) return;
    try {
      await api(`/api/admin/devices/${id}`, { method: "POST", body: JSON.stringify({ action: "revoke_pro" }) });
      await load();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <section style={card}>
        <h3 style={{ marginTop: 0 }}>Razorpay</h3>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <Pill ok={r.configured}>{r.configured ? `Connected · ${r.mode} mode` : "Keys missing"}</Pill>
          <Pill ok={r.webhookSecretSet}>{r.webhookSecretSet ? "Webhook secret set" : "Webhook secret missing"}</Pill>
          {r.fakeBilling && !r.configured && <Pill ok>Dev billing (instant fake purchases)</Pill>}
        </div>
        {r.configured ? <div>Key: <code>{r.keyId}</code></div> : <div>Set <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> in <code>backend/.env</code>, then restart.</div>}
        <div style={{ marginTop: 6 }}>Webhook URL: <code>{r.webhookUrl}</code></div>
        <small style={{ color: "var(--ink-3)" }}>
          Razorpay dashboard → Settings → Webhooks. Events: payment_link.paid, subscription.activated, subscription.charged, subscription.cancelled, subscription.completed, subscription.halted. The secret must equal <code>RAZORPAY_WEBHOOK_SECRET</code>.
        </small>
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
        <div style={{ ...card, background: "var(--side)" }}><div style={{ fontSize: 13 }}>Monthly recurring</div><div style={{ fontSize: 28, fontWeight: 600, letterSpacing: "-0.03em" }}>{c}{data.mrr}</div></div>
        {data.totals.map((t: any) => (
          <div key={t._id} style={{ ...card, background: "var(--side)" }}><div style={{ fontSize: 13 }}>{t._id} · 30d ({t.n})</div><div style={{ fontSize: 28, fontWeight: 600, letterSpacing: "-0.03em" }}>{c}{Math.round(t.amount * 100) / 100}</div></div>
        ))}
      </section>

      <section style={card}>
        <h3 style={{ marginTop: 0 }}>Plans, top-ups &amp; costs ({data.pricing.currency})</h3>
        <div style={{ display: "grid", gap: 10 }}>
          <div>Free: <input style={input} type="number" value={draft.plans.free.monthlyCredits} onChange={(e) => setDraft({ ...draft, plans: { ...draft.plans, free: { ...draft.plans.free, monthlyCredits: num(e.target.value) } } })} /> credits/mo · <input style={input} type="number" value={draft.plans.free.maxWidgets} onChange={(e) => setDraft({ ...draft, plans: { ...draft.plans, free: { ...draft.plans.free, maxWidgets: num(e.target.value) } } })} /> widgets</div>
          <div>Pro: {c}<input style={input} type="number" value={draft.plans.pro.price} onChange={(e) => setDraft({ ...draft, plans: { ...draft.plans, pro: { ...draft.plans.pro, price: num(e.target.value) } } })} />/mo · <input style={input} type="number" value={draft.plans.pro.monthlyCredits} onChange={(e) => setDraft({ ...draft, plans: { ...draft.plans, pro: { ...draft.plans.pro, monthlyCredits: num(e.target.value) } } })} /> credits/mo · <input style={input} type="number" value={draft.plans.pro.maxWidgets} onChange={(e) => setDraft({ ...draft, plans: { ...draft.plans, pro: { ...draft.plans.pro, maxWidgets: num(e.target.value) } } })} /> widgets</div>
          {(["s", "m", "l"] as const).map((k) => (
            <div key={k}>Top-up {k.toUpperCase()}: <input style={input} type="number" value={draft.topups[k].credits} onChange={(e) => setDraft({ ...draft, topups: { ...draft.topups, [k]: { ...draft.topups[k], credits: num(e.target.value) } } })} /> credits for {c}<input style={input} type="number" value={draft.topups[k].price} onChange={(e) => setDraft({ ...draft, topups: { ...draft.topups, [k]: { ...draft.topups[k], price: num(e.target.value) } } })} /></div>
          ))}
          <div>Cost per chat: <input style={input} type="number" value={draft.costs.chat} onChange={(e) => setDraft({ ...draft, costs: { ...draft.costs, chat: num(e.target.value) } })} /> · per widget: <input style={input} type="number" value={draft.costs.widget} onChange={(e) => setDraft({ ...draft, costs: { ...draft.costs, widget: num(e.target.value) } })} /></div>
        </div>
        <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center" }}>
          <button style={btn} onClick={save}>Save pricing</button>
          <button style={ghost} onClick={() => setDraft(data.pricing)}>Reset</button>
          <span>{msg}</span>
        </div>
        <small style={{ color: "var(--ink-3)" }}>Changing the Pro price creates a new Razorpay plan automatically. Existing subscribers keep their current price.</small>
      </section>

      <section style={{ ...card, overflowX: "auto" }}>
        <h3 style={{ marginTop: 0 }}>Subscriptions ({data.subscribers.length})</h3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead><tr style={{ textAlign: "left", color: "var(--ink-3)" }}><th>Device</th><th>Plan</th><th>Status</th><th>Renews / ends</th><th>Razorpay id</th><th /></tr></thead>
          <tbody>
            {data.subscribers.map((d: any) => (
              <tr key={d._id} style={{ borderTop: "1px solid var(--line)" }}>
                <td style={{ fontFamily: "monospace" }}>{d._id.slice(0, 8)}…</td>
                <td>{d.plan}</td>
                <td>{d.subscription?.status}{d.subscription?.cancelAtPeriodEnd ? " (cancels at period end)" : ""}</td>
                <td>{d.subscription?.currentPeriodEnd ? new Date(d.subscription.currentPeriodEnd).toLocaleDateString() : "–"}</td>
                <td style={{ fontFamily: "monospace" }}>{d.subscription?.razorpaySubscriptionId ?? "–"}</td>
                <td>{d.plan === "pro" && <button style={{ ...btn, background: "var(--critical)" }} onClick={() => revoke(d._id)}>Cancel now</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ ...card, overflowX: "auto" }}>
        <h3 style={{ marginTop: 0 }}>Recent payments</h3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead><tr style={{ textAlign: "left", color: "var(--ink-3)" }}><th>When</th><th>Type</th><th>Amount</th><th>Credits</th><th>Device</th><th>Payment id</th></tr></thead>
          <tbody>
            {data.payments.map((p: any) => (
              <tr key={p._id} style={{ borderTop: "1px solid var(--line)" }}>
                <td>{new Date(p.ts).toLocaleString()}</td><td>{p.kind}</td>
                <td>{sym[p.currency ?? "USD"] ?? ""}{p.amount ?? p.amountUsd}</td><td>{p.credits ?? "–"}</td>
                <td style={{ fontFamily: "monospace" }}>{p.deviceId.slice(0, 8)}…</td><td style={{ fontFamily: "monospace" }}>{p._id}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.payments.length && <p style={{ color: "var(--ink-4)" }}>No payments yet</p>}
      </section>
    </div>
  );
}
