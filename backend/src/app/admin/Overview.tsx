"use client";

import { useEffect, useState } from "react";
import { Bars, Card, Header, Stat, inr, type Api } from "./kit";

export default function Overview({ api }: { api: Api }) {
  const [s, setS] = useState<any>(null);
  const [err, setErr] = useState("");
  const load = () => api("/api/admin/stats").then(setS).catch((e) => setErr(e.message));
  useEffect(() => void load(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const t = s?.totals;
  const rev = s?.revenueTotals?.reduce((a: number, r: any) => a + (r.usd ?? 0), 0) ?? 0;
  const byok = s?.byokShare?.find((b: any) => b._id)?.n ?? 0;
  const ai = s?.byokShare?.reduce((a: number, b: any) => a + b.n, 0) ?? 0;

  return (
    <>
      <Header title="Overview" sub="Last 30 days unless noted">
        <button className="ad-b sec" onClick={load}>Refresh</button>
      </Header>
      {err ? <div className="ad-err">{err}</div> : null}
      {!s ? <p className="ad-none">Loading…</p> : (
        <>
          <div className="ad-grid">
            <Stat label="Devices" value={t.devices} />
            <Stat label="Active today" value={t.dau} />
            <Stat label="Active 7 days" value={t.wau} />
            <Stat label="Active 30 days" value={t.mau} />
            <Stat label="Pro subscribers" value={t.pro} />
            <Stat label="Revenue" value={inr(rev)} />
            <Stat label="Own-key AI calls" value={ai ? `${Math.round((byok / ai) * 100)}%` : "–"} />
          </div>
          <div className="ad-grid wide">
            <Card title="New devices (14 days)"><Bars rows={s.newByDay} value={(r) => r.n ?? 0} label={(r) => r._id} /></Card>
            <Card title="Daily active (14 days)"><Bars rows={s.activeByDay} value={(r) => r.n ?? 0} label={(r) => r._id} /></Card>
            <Card title="AI calls (14 days)"><Bars rows={s.usageByDay} value={(r) => r.calls ?? 0} label={(r) => r._id} /></Card>
            <Card title="Revenue (30 days)"><Bars rows={s.revenueByDay} value={(r) => r.usd ?? 0} label={(r) => r._id} /></Card>
          </div>
          <div className="ad-grid wide">
            <Card title="Top events (7 days)">
              <div className="ad-kv">{s.eventsByType.map((e: any) => (<><span key={e._id}>{e._id}</span><span>{e.n}</span></>))}</div>
              {!s.eventsByType.length ? <p className="ad-none">No events yet</p> : null}
            </Card>
            <Card title="AI usage (30 days)">
              {s.usageTotals.map((u: any) => (
                <p key={u._id} style={{ fontSize: 13.5, marginBottom: 6 }}><b>{u._id}</b> · {u.calls} calls · {(u.tokensIn ?? 0).toLocaleString()} in / {(u.tokensOut ?? 0).toLocaleString()} out · {u.credits} credits</p>
              ))}
              {!s.usageTotals.length ? <p className="ad-none">No usage yet</p> : null}
            </Card>
            <Card title="Platforms">
              <div className="ad-kv">{s.platforms.map((p: any) => (<><span key={String(p._id)}>{p._id ?? "unknown"}</span><span>{p.n}</span></>))}</div>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
