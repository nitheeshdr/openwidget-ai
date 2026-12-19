"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon, type IconName } from "../ui";
import "./admin.css";
import Analytics from "./Analytics";
import Billing from "./Billing";
import Devices from "./Devices";
import { Logo } from "./Logo";
import Overview from "./Overview";
import System from "./System";

const NAV: { group: string; items: { key: string; label: string; icon: IconName }[] }[] = [
  { group: "Insights", items: [{ key: "overview", label: "Overview", icon: "dashboard" }, { key: "analytics", label: "Analytics", icon: "analytics" }] },
  { group: "Manage", items: [{ key: "devices", label: "Devices", icon: "group" }, { key: "billing", label: "Billing", icon: "payments" }] },
  { group: "Server", items: [{ key: "system", label: "System", icon: "settings" }] },
];
const TITLES: Record<string, string> = { overview: "Overview", analytics: "Analytics", devices: "Devices", billing: "Billing", system: "System" };

export default function Admin() {
  const [token, setToken] = useState<string | null>(null);
  const [booting, setBooting] = useState(true);
  const [view, setView] = useState("overview");
  const [nav, setNav] = useState(false);

  const api = useCallback(
    async (path: string, init?: RequestInit) => {
      const r = await fetch(path, { ...init, headers: { "x-admin-token": token ?? "", "content-type": "application/json" } });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) setToken(null);
      if (!r.ok) throw new Error(j.error ?? "Request failed");
      return j;
    },
    [token],
  );

  // Restore a stored session, if it's still valid.
  useEffect(() => {
    const t = sessionStorage.getItem("admin_token");
    if (!t) return setBooting(false);
    fetch("/api/admin/session", { headers: { "x-admin-token": t } })
      .then((r) => r.ok && setToken(t))
      .finally(() => setBooting(false));
  }, []);

  const signOut = () => {
    sessionStorage.removeItem("admin_token");
    setToken(null);
  };

  if (booting) return <div className="ad-boot">Loading…</div>;
  if (!token) return <Login onDone={(t) => { sessionStorage.setItem("admin_token", t); setToken(t); }} />;

  return (
    <div className="ad-shell">
      <aside className={`ad-sb ${nav ? "open" : ""}`}>
        <div className="ad-brand"><Logo size={26} />OpenWidget AI</div>
        <nav className="ad-nav" aria-label="Admin">
          {NAV.map((g) => (
            <div key={g.group} className="ad-nav">
              <div className="ad-nav-h">{g.group}</div>
              {g.items.map((i) => (
                <button key={i.key} aria-current={view === i.key ? "page" : undefined} onClick={() => { setView(i.key); setNav(false); }}>
                  <Icon name={i.icon} size={18} />{i.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="ad-sb-foot">
          <div className="ad-nav"><button onClick={signOut}><Icon name="logout" size={18} />Sign out</button></div>
        </div>
      </aside>
      <div className="ad-main">
        <div className="ad-top">
          <button className="ad-b sec ad-menu" aria-label="Menu" onClick={() => setNav((v) => !v)}><Icon name="menu" size={18} /></button>
          <span>Admin</span><span>/</span><b>{TITLES[view]}</b>
        </div>
        <main className="ad-page">
          {view === "overview" && <Overview api={api} />}
          {view === "analytics" && <Analytics api={api} />}
          {view === "devices" && <Devices api={api} />}
          {view === "billing" && <Billing api={api} />}
          {view === "system" && <System api={api} />}
        </main>
      </div>
    </div>
  );
}

function Login({ onDone }: { onDone: (token: string) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "Couldn’t sign in.");
      onDone(j.token);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn’t sign in.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ad-login">
      <div className="ad-login-art">
        <div className="ad-brand" style={{ padding: 0 }}><Logo size={30} />OpenWidget AI</div>
        <div className="big">Run the business, <span>quietly.</span></div>
        <small>Admin console</small>
      </div>
      <div className="ad-login-main">
        <form className="ad-form" onSubmit={submit}>
          <h1>Sign in</h1>
          <p className="m">Use your admin email and password.</p>
          {err ? <div className="ad-err" role="alert" style={{ margin: 0 }}>{err}</div> : null}
          <label className="ad-field">Email
            <input type="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="ad-field">Password
            <span className="box">
              <input type={show ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} style={{ paddingRight: 44 }} />
              <button type="button" className="eye" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((v) => !v)}><Icon name={show ? "visibility_off" : "visibility"} size={18} /></button>
            </span>
          </label>
          <button className="ad-b pri lg" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
      </div>
    </div>
  );
}
