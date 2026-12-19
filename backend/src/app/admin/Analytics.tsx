"use client";

import { useEffect, useState } from "react";
import { Bars, Card, Header, Stat, inr, type Api } from "./kit";

export default function Analytics({ api }: { api: Api }) {
  const [days, setDays] = useState(30);
  const [a, setA] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    setErr("");
    api(`/api/admin/analytics?days=${days}`).then(setA).catch((e) => setErr(e.message));
  }, [api, days]);

  const k = a?.kpi;
  const list = (rows?: any[]) => (rows?.length ? rows.map((r) => <><span key={String(r._id)}>{String(r._id ?? "unknown")}</span><span>{r.n ?? r.calls ?? 0}</span></>) : <p className="ad-none">No data yet</p>);

  return (
    <>
      <Header title="Analytics" sub="Growth, AI usage and breakdowns">
        <select className="ad-sel" value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option></select>
      </Header>
      {err ? <div className="ad-err">{err}</div> : null}
      {!a ? <p className="ad-none">Loading…</p> : (
        <>
          {k ? (
            <div className="ad-grid">
              <Stat label="New devices" value={k.newDevices?.cur ?? 0} delta={k.newDevices} />
              <Stat label="Active devices" value={k.activeDevices?.cur ?? 0} delta={k.activeDevices} />
              <Stat label="AI calls" value={k.aiCalls?.cur ?? 0} delta={k.aiCalls} />
              <Stat label="Tokens" value={(k.tokens?.cur ?? 0).toLocaleString()} delta={k.tokens} />
              <Stat label="Revenue" value={inr(k.revenue?.cur)} delta={k.revenue} />
              <Stat label="Paying devices" value={k.payers?.cur ?? 0} delta={k.payers} />
              <Stat label="Monthly recurring" value={inr(k.mrr)} />
              <Stat label="Free to paid" value={`${k.conversion ?? 0}%`} />
              <Stat label="Own-key share" value={`${k.byokShare ?? 0}%`} />
              <Stat label="Stickiness (DAU/MAU)" value={`${k.stickiness ?? 0}%`} />
            </div>
          ) : null}
          <div className="ad-grid wide">
            <Card title="New devices"><Bars rows={a.series.growth} value={(r) => r.n} label={(r) => r.day} /></Card>
            <Card title="Active devices"><Bars rows={a.series.growth} value={(r) => r.active} label={(r) => r.day} /></Card>
            <Card title="AI calls"><Bars rows={a.series.ai} value={(r) => r.calls} label={(r) => r.day} /></Card>
            <Card title="Revenue"><Bars rows={a.series.revenue} value={(r) => r.usd} label={(r) => r.day} /></Card>
          </div>
          <div className="ad-grid wide">
            <Card title="Platforms"><div className="ad-kv">{list(a.breakdown?.platforms)}</div></Card>
            <Card title="App versions"><div className="ad-kv">{list(a.breakdown?.versions)}</div></Card>
            <Card title="AI provider"><div className="ad-kv">{list(a.breakdown?.byProvider)}</div></Card>
            <Card title="Events"><div className="ad-kv">{list(a.breakdown?.eventTypes)}</div></Card>
          </div>
        </>
      )}
    </>
  );
}
