"use client";

import { useState } from "react";
import { Area, Card, Empty, Funnel, Header, Heatmap, Ranked, Range, Stat, money, short, useAnalytics, type Api } from "./kit";

export default function Analytics({ api }: { api: Api }) {
  const [days, setDays] = useState(30);
  const { data: a, err, reload } = useAnalytics(api, days);
  const k = a?.kpi;
  const cur = a?.currency ?? "INR";
  const rank = (rows?: any[], key = "n") => (rows ?? []).map((r) => ({ label: String(r._id ?? "unknown"), value: Number(r[key]) || 0 }));
  const shade = (p: number | null) => (p === null ? undefined : { background: `rgba(36,36,36,${0.04 + (p / 100) * 0.5})`, color: p > 55 ? "var(--paper)" : undefined });

  return (
    <>
      <Header title="Analytics" sub="Growth, engagement, AI usage and revenue">
        <Range days={days} onChange={setDays} />
        <button className="ad-b sec" onClick={reload}>Refresh</button>
      </Header>
      {err ? <div className="ad-err">{err}</div> : null}
      {!a ? <p className="ad-none">Loading…</p> : (
        <>
          <div className="ad-grid">
            <Stat label="Google Play clicks (website)" value={k.playClicks.cur} delta={k.playClicks} />
            <Stat label="APK downloads (website)" value={k.apkClicks.cur} delta={k.apkClicks} />
            <Stat label="New devices" value={k.newDevices.cur} delta={k.newDevices} />
            <Stat label="Active devices" value={k.activeDevices.cur} delta={k.activeDevices} />
            <Stat label="Daily / monthly active" value={`${k.stickiness}%`} />
            <Stat label="AI calls" value={k.aiCalls.cur.toLocaleString()} delta={k.aiCalls} />
            <Stat label="Tokens" value={k.tokens.cur.toLocaleString()} delta={k.tokens} />
            <Stat label="Own-key share" value={`${k.byokShare}%`} />
            <Stat label="Revenue" value={money(k.revenue.cur, cur)} delta={k.revenue} />
            <Stat label="Paying devices" value={k.payers.cur} delta={k.payers} />
            <Stat label="Free to paid" value={`${k.conversion}%`} />
            <Stat label="Revenue per active device" value={money(k.arpu, cur)} />
            <Stat label="Credits outstanding" value={(k.creditsOutstanding.monthly + k.creditsOutstanding.topup).toLocaleString()} />
          </div>

          <p className="ad-sec">Trends</p>
          <div className="ad-grid wide">
            <Card title="New vs active devices"><Area rows={a.series.growth} x={(r) => short(r.day)} series={[{ key: "active", label: "Active" }, { key: "n", label: "New", dim: true }]} /></Card>
            <Card title="AI calls" sub="Chat and widgets"><Area rows={a.series.ai} x={(r) => short(r.day)} series={[{ key: "calls", label: "Calls" }, { key: "widget", label: "Widgets", dim: true }]} /></Card>
            <Card title="Tokens"><Area rows={a.series.ai.map((r: any) => ({ ...r, tokens: r.tokensIn + r.tokensOut }))} x={(r) => short(r.day)} series={[{ key: "tokens", label: "Tokens" }]} /></Card>
            <Card title="Revenue"><Area rows={a.series.revenue} x={(r) => short(r.day)} series={[{ key: "amount", label: "Revenue" }]} fmt={(n) => money(n, cur)} /></Card>
          </div>

          <p className="ad-sec">Engagement</p>
          <div className="ad-grid wide">
            <Card title="Conversion funnel" sub={`Last ${days} days`}><Funnel steps={a.funnel} /></Card>
            <Card title="Retention by signup week" sub="Share still active N days after install">
              <div className="ad-scroll">
                <table className="ad-tbl ad-ret">
                  <thead><tr><th>Week</th><th>Size</th>{a.retention.overall.map((r: any) => <th key={r.n}>D{r.n}</th>)}</tr></thead>
                  <tbody>
                    {a.retention.cohorts.map((c: any) => (
                      <tr key={c.week}><td>{c.week.slice(5)}</td><td>{c.size}</td>{c.ret.map((r: any) => <td key={r.n}><span className="c" style={{ ...shade(r.pct), display: "block", padding: "3px 0" }}>{r.pct === null ? "–" : `${r.pct}%`}</span></td>)}</tr>
                    ))}
                    <tr><td><b>All</b></td><td />{a.retention.overall.map((r: any) => <td key={r.n}><b>{r.pct === null ? "–" : `${r.pct}%`}</b></td>)}</tr>
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
          <Card title="When people use the app" sub="Events by weekday and hour (UTC)"><Heatmap grid={a.heatmap} /></Card>

          <p className="ad-sec">Breakdowns</p>
          <div className="ad-grid wide">
            <Card title="AI by type"><Ranked rows={rank(a.breakdown.byKind, "calls")} /></Card>
            <Card title="AI by provider"><Ranked rows={rank(a.breakdown.byProvider, "calls")} /></Card>
            <Card title="Platforms"><Ranked rows={rank(a.breakdown.platforms)} /></Card>
            <Card title="App versions"><Ranked rows={rank(a.breakdown.versions)} /></Card>
            <Card title="Subscription status"><Ranked rows={rank(a.breakdown.subStatus)} /></Card>
            <Card title="Revenue by type"><Ranked rows={rank(a.breakdown.revByKind, "amount")} fmt={(n) => money(n, cur)} /></Card>
            <Card title="Top events"><Ranked rows={rank(a.breakdown.eventTypes)} /></Card>
          </div>

          <p className="ad-sec">Heaviest users</p>
          <Card>
            {a.topUsers.length ? (
              <div className="ad-scroll"><table className="ad-tbl">
                <thead><tr><th>Device</th><th>AI calls</th><th>Tokens</th><th>Credits used</th><th>Key</th></tr></thead>
                <tbody>{a.topUsers.map((u: any) => (<tr key={u._id}><td className="ad-mono">{u._id.slice(0, 8)}…</td><td>{u.calls}</td><td>{u.tokens.toLocaleString()}</td><td>{u.credits}</td><td>{u.byok ? "Own" : "Server"}</td></tr>))}</tbody>
              </table></div>
            ) : <Empty>No AI usage in this period.</Empty>}
          </Card>
        </>
      )}
    </>
  );
}
