"use client";

import { useState, type ReactNode } from "react";

export type Api = (path: string, init?: RequestInit) => Promise<any>;
export const SYM: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };
export const money = (n: number | undefined, currency = "INR") => `${SYM[currency] ?? `${currency} `}${(Math.round((n ?? 0) * 100) / 100).toLocaleString()}`;
export const when = (d?: string | Date) => (d ? new Date(d).toLocaleString() : "–");
export const day = (d?: string | Date) => (d ? new Date(d).toLocaleDateString() : "–");
export const short = (d: string) => (d ? d.slice(5) : "");
export const pct = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 100) : null);

/** Number card with an optional change-vs-previous line and sparkline. */
export function Stat({ label, value, delta, spark }: { label: string; value: string | number; delta?: { cur: number; prev: number }; spark?: number[] }) {
  const p = delta ? pct(delta.cur, delta.prev) : null;
  return (
    <div className="ad-card ad-stat">
      <div className="l">{label}</div>
      <div className="v">{value}</div>
      <div className="f">
        {p !== null ? <span className={`d ${p >= 0 ? "up" : "down"}`}>{p >= 0 ? "↑" : "↓"} {Math.abs(p)}%</span> : <span className="d">&nbsp;</span>}
        {spark && spark.length > 1 ? <Spark values={spark} /> : null}
      </div>
    </div>
  );
}

export function Spark({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${28 - (v / max) * 26}`).join(" ");
  return (
    <svg className="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Pill({ tone, children }: { tone?: "ok" | "bad"; children: ReactNode }) {
  return <span className={`ad-pill ${tone ?? ""}`}>{children}</span>;
}

export function Card({ title, sub, children, action }: { title?: string; sub?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="ad-card">
      {title || action ? (
        <div className="ad-card-h">
          <div>{title ? <h3>{title}</h3> : null}{sub ? <p>{sub}</p> : null}</div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="ad-none">{children}</p>;
}

export function Header({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="ad-h">
      <div>
        <h1>{title}</h1>
        {sub ? <p>{sub}</p> : null}
      </div>
      {children ? <div className="ad-row">{children}</div> : null}
    </div>
  );
}

/** Line/area chart with gridlines, axis labels and a hover tooltip. One or two series. */
export function Area({ rows, x, series, height = 200, fmt = (n: number) => n.toLocaleString() }: {
  rows: any[];
  x: (r: any) => string;
  series: { key: string; label: string; dim?: boolean }[];
  height?: number;
  fmt?: (n: number) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  if (rows.length < 2) return <Empty>Not enough data yet.</Empty>;
  const W = 600, H = 160, pad = 4;
  const max = Math.max(1, ...rows.flatMap((r) => series.map((s) => Number(r[s.key]) || 0)));
  const px = (i: number) => (i / (rows.length - 1)) * W;
  const py = (v: number) => H - pad - (v / max) * (H - pad * 2);
  const line = (k: string) => rows.map((r, i) => `${i ? "L" : "M"}${px(i).toFixed(1)},${py(Number(r[k]) || 0).toFixed(1)}`).join(" ");
  return (
    <div className="ad-chart" style={{ height }}>
      <div className="ad-chart-y"><span>{fmt(max)}</span><span>{fmt(Math.round(max / 2))}</span><span>0</span></div>
      <div className="ad-chart-plot"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          setHover(Math.max(0, Math.min(rows.length - 1, Math.round(((e.clientX - b.left) / b.width) * (rows.length - 1)))));
        }}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
          {[0, 0.5, 1].map((t) => <line key={t} x1="0" x2={W} y1={py(max * t)} y2={py(max * t)} className="grid" vectorEffect="non-scaling-stroke" />)}
          {series.map((s, si) => (
            <g key={s.key}>
              {si === 0 ? <path d={`${line(s.key)} L${W},${H} L0,${H} Z`} className="fill" /> : null}
              <path d={line(s.key)} className={s.dim ? "ln dim" : "ln"} vectorEffect="non-scaling-stroke" />
            </g>
          ))}
          {hover !== null ? <line x1={px(hover)} x2={px(hover)} y1="0" y2={H} className="cur" vectorEffect="non-scaling-stroke" /> : null}
        </svg>
        {hover !== null ? (
          <div className="ad-tip" style={{ left: `${(hover / (rows.length - 1)) * 100}%` }}>
            <b>{x(rows[hover])}</b>
            {series.map((s) => <span key={s.key}>{s.label}: {fmt(Number(rows[hover][s.key]) || 0)}</span>)}
          </div>
        ) : null}
        <div className="ad-axis"><span>{x(rows[0])}</span><span>{x(rows[Math.floor(rows.length / 2)])}</span><span>{x(rows[rows.length - 1])}</span></div>
      </div>
    </div>
  );
}

/** Ranked list: label, proportional bar, value. */
export function Ranked({ rows, fmt = (n: number) => n.toLocaleString() }: { rows: { label: string; value: number }[]; fmt?: (n: number) => string }) {
  if (!rows.length) return <Empty>No data yet.</Empty>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="ad-rank">
      {rows.map((r) => (
        <div key={r.label} className="r">
          <span className="n">{r.label}</span>
          <span className="b"><i style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="v">{fmt(r.value)}</span>
        </div>
      ))}
    </div>
  );
}

export function Funnel({ steps }: { steps: { step: string; n: number }[] }) {
  const top = Math.max(1, steps[0]?.n ?? 1);
  return (
    <div className="ad-rank">
      {steps.map((s, i) => (
        <div key={s.step} className="r">
          <span className="n">{s.step}</span>
          <span className="b"><i style={{ width: `${Math.min(100, (s.n / top) * 100)}%` }} /></span>
          <span className="v">{s.n.toLocaleString()}{i ? ` · ${Math.round((s.n / top) * 100)}%` : ""}</span>
        </div>
      ))}
    </div>
  );
}

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function Heatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(1, ...grid.flat());
  return (
    <div className="ad-heat">
      {grid.map((row, d) => (
        <div key={d} className="hr"><span>{DOW[d]}</span>{row.map((n, h) => <i key={h} title={`${DOW[d]} ${h}:00 · ${n}`} style={{ opacity: n ? 0.12 + (n / max) * 0.88 : 0.04 }} />)}</div>
      ))}
      <div className="hr hx"><span />{Array.from({ length: 24 }, (_, h) => <em key={h}>{h % 6 === 0 ? h : ""}</em>)}</div>
    </div>
  );
}

import { useEffect } from "react";

export function useAnalytics(api: Api, days: number) {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setErr("");
    api(`/api/admin/analytics?days=${days}`).then(setData).catch((e) => setErr(e.message));
  }, [api, days, tick]);
  return { data, err, reload: () => setTick((t) => t + 1) };
}

export function Range({ days, onChange }: { days: number; onChange: (d: number) => void }) {
  return (
    <div className="ad-seg" role="group" aria-label="Date range">
      {[7, 30, 90].map((d) => <button key={d} aria-pressed={days === d} onClick={() => onChange(d)}>{d} days</button>)}
    </div>
  );
}
