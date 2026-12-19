"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, Empty, Header, Pill, day, money, when, type Api } from "./kit";

export default function Devices({ api }: { api: Api }) {
  const [list, setList] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [plan, setPlan] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("lastSeenAt");
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      setErr("");
      const j = await api(`/api/admin/devices?plan=${plan}&sort=${sort}&q=${encodeURIComponent(q)}`);
      setList(j.devices);
      setTotal(j.total);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [api, plan, sort, q]);
  useEffect(() => void load(), [load]);

  return (
    <>
      <Header title="Devices" sub={`${total} total`}>
        <input className="ad-in" placeholder="Device ID starts with" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void load()} />
        <select className="ad-sel" value={plan} onChange={(e) => setPlan(e.target.value)}><option value="">All plans</option><option value="free">Free</option><option value="pro">Pro</option></select>
        <select className="ad-sel" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="lastSeenAt">Last seen</option><option value="createdAt">Newest</option><option value="topupCredits">Top-up credits</option><option value="monthlyCredits">Monthly credits</option>
        </select>
        <button className="ad-b sec" onClick={load}>Refresh</button>
      </Header>
      {err ? <div className="ad-err">{err}</div> : null}
      <Card>
        <div className="ad-scroll">
          <table className="ad-tbl">
            <thead><tr><th>Device</th><th>Plan</th><th>Credits</th><th>Platform</th><th>Version</th><th>Joined</th><th>Last seen</th></tr></thead>
            <tbody>
              {list.map((d) => (
                <tr key={d._id} className="click" onClick={() => setOpen(d._id)}>
                  <td className="ad-mono">{d._id.slice(0, 8)}…</td>
                  <td><Pill tone={d.plan === "pro" ? "ok" : undefined}>{d.plan}</Pill></td>
                  <td>{d.monthlyCredits} + {d.topupCredits}</td>
                  <td>{d.platform ?? "–"}</td><td>{d.appVersion ?? "–"}</td>
                  <td>{day(d.createdAt)}</td><td>{when(d.lastSeenAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.length ? <Empty>No devices match.</Empty> : null}
      </Card>
      {open ? <Drawer id={open} api={api} onClose={() => setOpen(null)} onChanged={load} /> : null}
    </>
  );
}

function Drawer({ id, api, onClose, onChanged }: { id: string; api: Api; onClose: () => void; onChanged: () => void }) {
  const [d, setD] = useState<any>(null);
  const [amount, setAmount] = useState(100);
  const [days, setDays] = useState(30);
  const [msg, setMsg] = useState("");

  const load = useCallback(() => api(`/api/admin/devices/${id}`).then(setD).catch((e) => setMsg(e.message)), [api, id]);
  useEffect(() => void load(), [load]);

  const act = async (body: object, ok: string) => {
    try {
      await api(`/api/admin/devices/${id}`, { method: "POST", body: JSON.stringify(body) });
      setMsg(ok);
      await load();
      onChanged();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  const dev = d?.device;
  return (
    <>
      <div className="ad-scrim" onClick={onClose} />
      <aside className="ad-drawer" role="dialog" aria-label="Device details">
        <div className="ad-row" style={{ justifyContent: "space-between" }}>
          <h2 className="ad-mono" style={{ fontFamily: "var(--mono)", fontSize: 16 }}>{id.slice(0, 13)}…</h2>
          <button className="ad-b sec" onClick={onClose}>Close</button>
        </div>
        {msg ? <div className="ad-ok">{msg}</div> : null}
        {!dev ? <p className="ad-none">Loading…</p> : (
          <>
            <Card title="Account">
              <div className="ad-kv">
                <span>Plan</span><span>{dev.plan}{dev.subscription?.status ? ` · ${dev.subscription.status}` : ""}</span>
                <span>Credits</span><span>{dev.monthlyCredits} monthly + {dev.topupCredits} top-up</span>
                <span>Resets</span><span>{day(dev.creditsResetAt)}</span>
                <span>Period ends</span><span>{day(dev.subscription?.currentPeriodEnd)}</span>
                <span>Joined</span><span>{when(dev.createdAt)}</span>
                <span>Last seen</span><span>{when(dev.lastSeenAt)}</span>
                <span>Platform</span><span>{dev.platform ?? "–"} {dev.appVersion ?? ""}</span>
                <span>AI calls</span><span>{d.totals.calls} · {d.totals.credits} credits</span>
              </div>
            </Card>
            <Card title="Actions">
              <div className="ad-row" style={{ marginBottom: 10 }}>
                {dev.plan === "free" ? (
                  <>
                    <input className="ad-in num" type="number" min={1} value={days} onChange={(e) => setDays(Number(e.target.value))} />
                    <button className="ad-b pri" onClick={() => act({ action: "grant_pro", days }, "Pro granted")}>Grant Pro (days)</button>
                  </>
                ) : (
                  <button className="ad-b dng" onClick={() => confirm("Cancel this subscription now?") && act({ action: "revoke_pro" }, "Pro revoked")}>Revoke Pro</button>
                )}
              </div>
              <div className="ad-row">
                <input className="ad-in num" type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
                <button className="ad-b sec" onClick={() => act({ action: "add_credits", amount }, "Credits added")}>Add credits</button>
              </div>
            </Card>
            <Card title="Payments">
              {d.payments.length ? (
                <table className="ad-tbl"><tbody>{d.payments.map((p: any) => (<tr key={p._id}><td>{when(p.ts)}</td><td>{p.kind}</td><td>{money(p.amount ?? p.amountUsd, p.currency)}</td></tr>))}</tbody></table>
              ) : <Empty>No payments.</Empty>}
            </Card>
            <Card title="Recent AI usage">
              {d.recentUsage.length ? (
                <table className="ad-tbl"><tbody>{d.recentUsage.map((u: any, i: number) => (<tr key={i}><td>{when(u.ts)}</td><td>{u.kind}</td><td>{u.byok ? "own key" : `${u.credits} cr`}</td></tr>))}</tbody></table>
              ) : <Empty>No usage.</Empty>}
            </Card>
            <Card title="Recent events">
              {d.recentEvents.length ? (
                <table className="ad-tbl"><tbody>{d.recentEvents.map((e: any, i: number) => (<tr key={i}><td>{when(e.ts)}</td><td>{e.type}</td></tr>))}</tbody></table>
              ) : <Empty>No events.</Empty>}
            </Card>
          </>
        )}
      </aside>
    </>
  );
}
