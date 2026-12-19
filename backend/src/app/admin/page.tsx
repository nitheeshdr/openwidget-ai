"use client";

import { useCallback, useEffect, useState } from "react";
import BillingTab from "./BillingTab";

type Row = { _id: string; n?: number; usd?: number; calls?: number; tokensIn?: number; tokensOut?: number; credits?: number };
interface Stats {
  totals: { devices: number; dau: number; wau: number; mau: number; pro: number; free: number };
  newByDay: Row[];
  activeByDay: Row[];
  eventsByType: Row[];
  usageByDay: Row[];
  usageTotals: Row[];
  byokShare: { _id: boolean; n: number }[];
  revenueByDay: Row[];
  revenueTotals: Row[];
  platforms: { _id: string | null; n: number }[];
}
interface Device {
  _id: string;
  plan: "free" | "pro";
  platform?: string;
  createdAt: string;
  lastSeenAt: string;
  monthlyCredits: number;
  topupCredits: number;
  subscription?: { status: string; currentPeriodEnd?: string };
}

const card: React.CSSProperties = { background: "var(--raised)", borderRadius: 12, padding: 20, border: "1px solid var(--line)" };
const btn: React.CSSProperties = { border: 0, borderRadius: 8, padding: "7px 14px", fontWeight: 500, background: "var(--ink)", color: "var(--raised)", cursor: "pointer" };
const ghost: React.CSSProperties = { ...btn, background: "var(--paper)", color: "var(--ink)", border: "1px solid var(--line-2)" };

function Bars({ rows, field, fmt = (n: number) => String(n) }: { rows: Row[]; field: "n" | "usd" | "calls"; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r[field] ?? 0));
  if (!rows.length) return <p style={{ color: "var(--ink-4)" }}>No data yet</p>;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 120 }}>
      {rows.map((r) => (
        <div key={r._id} title={`${r._id}: ${fmt(r[field] ?? 0)}`} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", height: "100%" }}>
          <div style={{ background: "var(--ink)", borderRadius: "8px 8px 2px 2px", height: `${((r[field] ?? 0) / max) * 100}%`, minHeight: 3 }} />
        </div>
      ))}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div style={{ ...card, background: "var(--side)" }}>
      <div style={{ fontSize: 13, color: "var(--ink-3)" }}>{label}</div>
      <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.03em" }}>{value}</div>
    </div>
  );
}

export default function Admin() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [plan, setPlan] = useState("");
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<"overview" | "billing">("overview");

  const api = useCallback(
    async (path: string, init?: RequestInit) => {
      const r = await fetch(path, { ...init, headers: { "x-admin-token": token, "content-type": "application/json" } });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Request failed");
      return j;
    },
    [token],
  );

  const signIn = async () => {
    setErr("");
    try {
      const r = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Sign in failed");
      sessionStorage.setItem("admin_token", j.token);
      setPassword("");
      setToken(j.token);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Sign in failed");
    }
  };

  const load = useCallback(async () => {
    try {
      setErr("");
      const [s, d] = await Promise.all([
        api("/api/admin/stats"),
        api(`/api/admin/devices?plan=${plan}&q=${encodeURIComponent(q)}`),
      ]);
      setStats(s);
      setDevices(d.devices);
      setAuthed(true);
      sessionStorage.setItem("admin_token", token);
    } catch (e) {
      setAuthed(false);
      setErr((e as Error).message);
    }
  }, [api, plan, q, token]);

  useEffect(() => {
    const t = sessionStorage.getItem("admin_token");
    if (t) setToken(t);
  }, []);
  useEffect(() => {
    if (token && sessionStorage.getItem("admin_token") === token) void load();
  }, [token, load]);

  const act = async (id: string, body: object) => {
    try {
      await api(`/api/admin/devices/${id}`, { method: "POST", body: JSON.stringify(body) });
      await load();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const t = stats?.totals;
  const rev30 = stats?.revenueTotals.reduce((a, r) => a + (r.usd ?? 0), 0) ?? 0;
  const byok = stats?.byokShare.find((b) => b._id)?.n ?? 0;
  const allAi = stats?.byokShare.reduce((a, b) => a + b.n, 0) ?? 0;

  return (
    <main style={{ fontFamily: "var(--sans)", background: "var(--paper)", minHeight: "100vh", padding: 24, color: "var(--ink)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <h1 style={{ marginTop: 0, fontFamily: "var(--brand-serif)", fontWeight: 400, fontSize: 30, letterSpacing: "-0.02em" }}>
          <svg width={40} height={40} viewBox="0 0 200 200" aria-hidden="true" style={{ verticalAlign: "middle", marginRight: 12 }}>
            <path d="M100.00 68.75C108.55 88.49 88.56 108.52 68.80 100.00L64.52 98.15C59.08 95.80 52.92 95.81 47.49 98.16L43.25 100.00C23.51 108.55 3.48 88.56 12.00 68.80L13.85 64.52C16.20 59.08 16.19 52.92 13.84 47.49L12.00 43.25C3.45 23.51 23.44 3.48 43.20 12.00L47.48 13.85C52.92 16.20 59.08 16.19 64.51 13.84L68.75 12.00C88.49 3.45 108.52 23.44 100.00 43.20L98.15 47.48C95.80 52.92 95.81 59.08 98.16 64.51Z" fill="#0957D0" />
            <path d="M145.29 12.00C148.89 8.05 155.11 8.05 158.71 12.00L158.71 12.00C161.10 14.62 164.80 15.61 168.19 14.54L168.19 14.54C173.28 12.91 178.67 16.03 179.81 21.25L179.81 21.25C180.57 24.72 183.28 27.43 186.75 28.19L186.75 28.19C191.97 29.33 195.09 34.72 193.46 39.81L193.46 39.81C192.39 43.20 193.38 46.90 196.00 49.29L196.00 49.29C199.95 52.89 199.95 59.11 196.00 62.71L196.00 62.71C193.38 65.10 192.39 68.80 193.46 72.19L193.46 72.19C195.09 77.28 191.97 82.67 186.75 83.81L186.75 83.81C183.28 84.57 180.57 87.28 179.81 90.75L179.81 90.75C178.67 95.97 173.28 99.09 168.19 97.46L168.19 97.46C164.80 96.39 161.10 97.38 158.71 100.00L158.71 100.00C155.11 103.95 148.89 103.95 145.29 100.00L145.29 100.00C142.90 97.38 139.20 96.39 135.81 97.46L135.81 97.46C130.72 99.09 125.33 95.97 124.19 90.75L124.19 90.75C123.43 87.28 120.72 84.57 117.25 83.81L117.25 83.81C112.03 82.67 108.91 77.28 110.54 72.19L110.54 72.19C111.61 68.80 110.62 65.10 108.00 62.71L108.00 62.71C104.05 59.11 104.05 52.89 108.00 49.29L108.00 49.29C110.62 46.90 111.61 43.20 110.54 39.81L110.54 39.81C108.91 34.72 112.03 29.33 117.25 28.19L117.25 28.19C120.72 27.43 123.43 24.72 124.19 21.25L124.19 21.25C125.33 16.03 130.72 12.91 135.81 14.54L135.81 14.54C139.20 15.61 142.90 14.62 145.29 12.00Z" fill="#0957D0" />
            <path d="M15.52 152.00A40.48 40.48 0 0 1 96.48 152.00L96.48 173.05Q96.48 190.86 80.29 190.86Q68.14 190.86 56.00 184.38Q43.86 190.86 31.71 190.86Q15.52 190.86 15.52 173.05Z" fill="#0957D0" />
            <path d="M178.05 152.00L179.01 152.30C181.69 153.15 184.18 154.49 186.36 156.27L186.36 156.27C191.97 160.82 195.02 167.81 194.55 175.02L194.55 175.06C193.78 186.84 184.00 196.00 172.20 196.00L131.80 196.00C120.00 196.00 110.22 186.84 109.45 175.06L109.45 175.02C108.98 167.81 112.03 160.82 117.64 156.27L117.64 156.27C119.82 154.49 122.31 153.15 124.99 152.30L125.95 152.00L124.99 151.70C122.31 150.85 119.82 149.51 117.64 147.73L117.64 147.73C112.03 143.18 108.98 136.19 109.45 128.98L109.45 128.94C110.22 117.16 120.00 108.00 131.80 108.00L172.20 108.00C184.00 108.00 193.78 117.16 194.55 128.94L194.55 128.98C195.02 136.19 191.97 143.18 186.36 147.73L186.36 147.73C184.18 149.51 181.69 150.85 179.01 151.70Z" fill="#0957D0" />
          </svg>
          OpenWidget AI <span style={{ color: "var(--ink-4)" }}>admin</span>
        </h1>
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {!authed && (
            <>
              <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ padding: 10, borderRadius: 8, border: "1px solid var(--line-2)", background: "var(--paper)", flex: 1, maxWidth: 260 }} />
              <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void signIn()} style={{ padding: 10, borderRadius: 8, border: "1px solid var(--line-2)", background: "var(--paper)", flex: 1, maxWidth: 260 }} />
            </>
          )}
          <button style={btn} onClick={authed ? load : signIn}>{authed ? "Refresh" : "Sign in"}</button>
        </div>
        {err && <p style={{ color: "var(--critical)" }}>{err}</p>}
        {authed && (
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <button style={tab === "overview" ? btn : ghost} onClick={() => setTab("overview")}>Overview</button>
            <button style={tab === "billing" ? btn : ghost} onClick={() => setTab("billing")}>Billing &amp; subscriptions</button>
          </div>
        )}
        {authed && tab === "billing" && <BillingTab api={api} />}

        {stats && t && tab === "overview" && (
          <>
            <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
              <Stat label="Devices" value={t.devices} />
              <Stat label="Active today" value={t.dau} />
              <Stat label="Active 7d" value={t.wau} />
              <Stat label="Active 30d" value={t.mau} />
              <Stat label="Pro subscribers" value={t.pro} />
              <Stat label="Revenue 30d" value={`₹${rev30.toFixed(2)}`} />
              <Stat label="BYOK share of AI calls" value={allAi ? `${Math.round((byok / allAi) * 100)}%` : "–"} />
            </section>

            <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 12, marginTop: 12 }}>
              <div style={card}><h3 style={{ marginTop: 0 }}>New devices (14d)</h3><Bars rows={stats.newByDay} field="n" /></div>
              <div style={card}><h3 style={{ marginTop: 0 }}>Daily active (14d)</h3><Bars rows={stats.activeByDay} field="n" /></div>
              <div style={card}><h3 style={{ marginTop: 0 }}>AI calls (14d)</h3><Bars rows={stats.usageByDay} field="calls" /></div>
              <div style={card}><h3 style={{ marginTop: 0 }}>Revenue (30d)</h3><Bars rows={stats.revenueByDay} field="usd" fmt={(n) => `₹${n.toFixed(2)}`} /></div>
            </section>

            <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 12, marginTop: 12 }}>
              <div style={card}>
                <h3 style={{ marginTop: 0 }}>Top events (7d)</h3>
                {stats.eventsByType.map((e) => (
                  <div key={e._id} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}><span>{e._id}</span><b>{e.n}</b></div>
                ))}
              </div>
              <div style={card}>
                <h3 style={{ marginTop: 0 }}>AI usage (30d)</h3>
                {stats.usageTotals.map((u) => (
                  <div key={u._id} style={{ padding: "4px 0" }}>
                    <b>{u._id}</b>: {u.calls} calls · {(u.tokensIn ?? 0).toLocaleString()} in / {(u.tokensOut ?? 0).toLocaleString()} out tokens · {u.credits} credits
                  </div>
                ))}
                <h3>Platforms</h3>
                {stats.platforms.map((p) => (
                  <div key={String(p._id)} style={{ display: "flex", justifyContent: "space-between" }}><span>{p._id ?? "unknown"}</span><b>{p.n}</b></div>
                ))}
              </div>
            </section>

            <section style={{ ...card, marginTop: 12, overflowX: "auto" }}>
              <h3 style={{ marginTop: 0 }}>Devices &amp; subscriptions</h3>
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <input placeholder="Device id prefix" value={q} onChange={(e) => setQ(e.target.value)} style={{ padding: 8, borderRadius: 8, border: "1px solid var(--line-2)", background: "var(--paper)" }} />
                <select value={plan} onChange={(e) => setPlan(e.target.value)} style={{ padding: 8, borderRadius: 8, border: "1px solid var(--line-2)", background: "var(--paper)" }}>
                  <option value="">All plans</option><option value="free">Free</option><option value="pro">Pro</option>
                </select>
                <button style={ghost} onClick={load}>Search</button>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead><tr style={{ textAlign: "left", color: "var(--ink-3)" }}><th>Device</th><th>Plan</th><th>Credits</th><th>Last seen</th><th>Actions</th></tr></thead>
                <tbody>
                  {devices.map((d) => (
                    <tr key={d._id} style={{ borderTop: "1px solid var(--line)" }}>
                      <td style={{ fontFamily: "monospace" }}>{d._id.slice(0, 8)}… <small>{d.platform}</small></td>
                      <td>{d.plan}{d.subscription?.status && d.plan === "pro" ? ` (${d.subscription.status})` : ""}</td>
                      <td>{d.monthlyCredits} + {d.topupCredits}</td>
                      <td>{new Date(d.lastSeenAt).toLocaleString()}</td>
                      <td style={{ display: "flex", gap: 6, padding: "6px 0" }}>
                        {d.plan === "free" ? (
                          <button style={btn} onClick={() => act(d._id, { action: "grant_pro", days: 30 })}>Grant Pro 30d</button>
                        ) : (
                          <button style={{ ...btn, background: "var(--critical)" }} onClick={() => confirm("Cancel this subscription?") && act(d._id, { action: "revoke_pro" })}>Revoke Pro</button>
                        )}
                        <button style={ghost} onClick={() => act(d._id, { action: "add_credits", amount: 100 })}>+100 credits</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
