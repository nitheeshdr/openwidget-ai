"use client";

import { useState } from "react";
import { Area, Card, Empty, Header, Range, Stat, day, money, short, useAnalytics, when, type Api } from "./kit";

export default function Overview({ api, go }: { api: Api; go: (view: string) => void }) {
  const [days, setDays] = useState(30);
  const { data: a, err, reload } = useAnalytics(api, days);
  const k = a?.kpi;
  const cur = a?.currency ?? "INR";
  const col = (rows: any[], key: string) => rows.map((r) => Number(r[key]) || 0);

  return (
    <>
      <Header title="Overview" sub="How the app is doing">
        <Range days={days} onChange={setDays} />
        <button className="ad-b sec" onClick={reload}>Refresh</button>
      </Header>
      {err ? <div className="ad-err">{err}</div> : null}
      {!a ? <p className="ad-none">Loading…</p> : (
        <>
          {k.lowCredit > 0 ? (
            <div className="ad-note">
              <span><b>{k.lowCredit}</b> free {k.lowCredit === 1 ? "device is" : "devices are"} almost out of credits, likely buyers.</span>
              <button className="ad-b sec" style={{ marginLeft: "auto" }} onClick={() => go("devices")}>View devices</button>
            </div>
          ) : null}
          <div className="ad-grid">
            <Stat label="Devices" value={k.totalDevices.toLocaleString()} delta={k.newDevices} spark={col(a.series.growth, "n")} />
            <Stat label={`Active (${days} days)`} value={k.activeDevices.cur.toLocaleString()} delta={k.activeDevices} spark={col(a.series.growth, "active")} />
            <Stat label="AI calls" value={k.aiCalls.cur.toLocaleString()} delta={k.aiCalls} spark={col(a.series.ai, "calls")} />
            <Stat label="Revenue" value={money(k.revenue.cur, cur)} delta={k.revenue} spark={col(a.series.revenue, "amount")} />
            <Stat label="Monthly recurring" value={money(k.mrr, cur)} />
            <Stat label="Pro subscribers" value={k.proDevices} />
          </div>

          <div className="ad-grid two">
            <Card title="Growth" sub="New and active devices per day">
              <Area rows={a.series.growth} x={(r) => short(r.day)} series={[{ key: "active", label: "Active" }, { key: "n", label: "New", dim: true }]} />
            </Card>
            <Card title="Revenue" sub="Per day">
              <Area rows={a.series.revenue} x={(r) => short(r.day)} series={[{ key: "amount", label: "Revenue" }]} fmt={(n) => money(n, cur)} />
            </Card>
          </div>

          <div className="ad-grid wide">
            <Card title="Recent payments" action={<button className="ad-b sec" onClick={() => go("billing")}>All</button>}>
              {a.recentPayments.length ? (
                <table className="ad-tbl"><tbody>
                  {a.recentPayments.slice(0, 6).map((p: any) => (
                    <tr key={p._id}><td>{day(p.ts)}</td><td>{p.kind}</td><td style={{ textAlign: "right" }}>{money(p.amount ?? p.amountUsd, p.currency ?? "USD")}</td></tr>
                  ))}
                </tbody></table>
              ) : <Empty>No payments yet.</Empty>}
            </Card>
            <Card title="Recent activity">
              {a.recentEvents.length ? (
                <table className="ad-tbl"><tbody>
                  {a.recentEvents.slice(0, 6).map((e: any, i: number) => (
                    <tr key={i}><td>{e.type}</td><td className="ad-mono">{String(e.deviceId).slice(0, 8)}</td><td style={{ textAlign: "right", color: "var(--ink-4)" }}>{when(e.ts)}</td></tr>
                  ))}
                </tbody></table>
              ) : <Empty>No events yet.</Empty>}
            </Card>
          </div>
        </>
      )}
    </>
  );
}
