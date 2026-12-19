"use client";

import { useRef, useState, type ReactNode } from "react";

export const COLORS = ["#0957d0", "#7a5ea8", "#00875a", "#c26a00", "#b3261e", "#00829b"];
type Row = Record<string, number | string>;
export interface Series {
  key: string;
  label: string;
  color?: string;
}

export const fmt = (n: number | undefined | null, d = 0) =>
  n == null || Number.isNaN(n) ? "–" : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}k` : n.toLocaleString(undefined, { maximumFractionDigits: d });
export const usd = (n: number | undefined) => `$${(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const W = 640;
const H = 220;
const P = { l: 40, r: 10, t: 10, b: 24 };

function scale(max: number) {
  const m = max <= 0 ? 1 : max;
  const mag = 10 ** Math.floor(Math.log10(m));
  const step = [1, 2, 5, 10].map((x) => x * mag).find((s) => m / s <= 4) ?? mag * 10;
  return { top: Math.ceil(m / step) * step, step };
}

function Frame({ data, top, step, children, onMove, onLeave, tip }: {
  data: Row[]; top: number; step: number; children: ReactNode; onMove: (i: number) => void; onLeave: () => void; tip: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  const y = (v: number) => P.t + (1 - v / top) * (H - P.t - P.b);
  const labelEvery = Math.ceil(data.length / 6);
  return (
    <div className="rel" ref={ref}>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          onMove(Math.max(0, Math.min(data.length - 1, Math.round(((x - P.l) / (W - P.l - P.r)) * (data.length - 1)))));
        }}
        onPointerLeave={onLeave}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#e3e2e6" />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#74777f">{fmt(t)}</text>
          </g>
        ))}
        {data.map((d, i) =>
          i % labelEvery === 0 ? (
            <text key={i} x={P.l + (i / Math.max(data.length - 1, 1)) * (W - P.l - P.r)} y={H - 6} textAnchor="middle" fontSize="11" fill="#74777f">
              {String(d.day).slice(5)}
            </text>
          ) : null,
        )}
        {children}
      </svg>
      {tip}
    </div>
  );
}

function Legend({ series }: { series: Series[] }) {
  return (
    <div className="legend">
      {series.map((s, i) => (
        <span key={s.key}><i style={{ background: s.color ?? COLORS[i % COLORS.length] }} />{s.label}</span>
      ))}
    </div>
  );
}

function Tip({ data, i, series }: { data: Row[]; i: number | null; series: Series[] }) {
  if (i == null) return null;
  const left = `${((P.l + (i / Math.max(data.length - 1, 1)) * (W - P.l - P.r)) / W) * 100}%`;
  return (
    <div className="tip" style={{ left, top: 40 }}>
      <b>{String(data[i].day)}</b>
      {series.map((s) => (
        <div key={s.key}>{s.label}: {fmt(Number(data[i][s.key]), 2)}</div>
      ))}
    </div>
  );
}

export function AreaChart({ data, series }: { data: Row[]; series: Series[] }) {
  const [hi, setHi] = useState<number | null>(null);
  const max = Math.max(...data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0)), 1);
  const { top, step } = scale(max);
  const x = (i: number) => P.l + (i / Math.max(data.length - 1, 1)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - v / top) * (H - P.t - P.b);
  return (
    <>
      <Legend series={series} />
      <Frame data={data} top={top} step={step} onMove={setHi} onLeave={() => setHi(null)} tip={<Tip data={data} i={hi} series={series} />}>
        {series.map((s, si) => {
          const c = s.color ?? COLORS[si % COLORS.length];
          const pts = data.map((d, i) => `${x(i)},${y(Number(d[s.key]) || 0)}`);
          return (
            <g key={s.key}>
              <defs>
                <linearGradient id={`g-${s.key}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor={c} stopOpacity=".28" />
                  <stop offset="1" stopColor={c} stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon points={`${x(0)},${y(0)} ${pts.join(" ")} ${x(data.length - 1)},${y(0)}`} fill={`url(#g-${s.key})`} />
              <polyline points={pts.join(" ")} fill="none" stroke={c} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              {hi != null && <circle cx={x(hi)} cy={y(Number(data[hi][s.key]) || 0)} r="5" fill="#fff" stroke={c} strokeWidth="2.5" />}
            </g>
          );
        })}
      </Frame>
    </>
  );
}

export function BarChart({ data, series, stacked = true }: { data: Row[]; series: Series[]; stacked?: boolean }) {
  const [hi, setHi] = useState<number | null>(null);
  const totals = data.map((d) => (stacked ? series.reduce((a, s) => a + (Number(d[s.key]) || 0), 0) : Math.max(...series.map((s) => Number(d[s.key]) || 0))));
  const { top, step } = scale(Math.max(...totals, 1));
  const y = (v: number) => P.t + (1 - v / top) * (H - P.t - P.b);
  const slot = (W - P.l - P.r) / data.length;
  const bw = Math.max(Math.min(slot * 0.66, 26), 3);
  return (
    <>
      <Legend series={series} />
      <Frame data={data} top={top} step={step} onMove={setHi} onLeave={() => setHi(null)} tip={<Tip data={data} i={hi} series={series} />}>
        {data.map((d, i) => {
          let acc = 0;
          const cx = P.l + slot * i + slot / 2;
          return (
            <g key={i} opacity={hi == null || hi === i ? 1 : 0.55}>
              {series.map((s, si) => {
                const v = Number(d[s.key]) || 0;
                const y0 = y(acc);
                const y1 = y(acc + v);
                if (stacked) acc += v;
                if (!v) return null;
                return <rect key={s.key} x={cx - bw / 2} y={y1} width={bw} height={Math.max(y0 - y1, 1)} rx={Math.min(bw / 2, 5)} fill={s.color ?? COLORS[si % COLORS.length]} />;
              })}
            </g>
          );
        })}
      </Frame>
    </>
  );
}

export function Donut({ items, center }: { items: { label: string; value: number }[]; center?: string }) {
  const total = items.reduce((a, b) => a + b.value, 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  let off = 0;
  return (
    <div className="row" style={{ gap: 20, flexWrap: "wrap" }}>
      <svg width="150" height="150" viewBox="0 0 140 140" role="img" style={{ flex: "none" }}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#eeedf1" strokeWidth="20" />
        {total > 0 &&
          items.map((it, i) => {
            const len = (it.value / total) * C;
            const el = (
              <circle key={it.label} cx="70" cy="70" r={R} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="20" strokeDasharray={`${Math.max(len - 2, 0)} ${C}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />
            );
            off += len;
            return el;
          })}
        <text x="70" y="68" textAnchor="middle" fontSize="22" fontWeight="700" fill="#1a1b20">{center ?? fmt(total)}</text>
        <text x="70" y="86" textAnchor="middle" fontSize="11" fill="#74777f">total</text>
      </svg>
      <div style={{ display: "grid", gap: 8, fontSize: 14, minWidth: 120 }}>
        {items.length === 0 && <span className="muted">No data yet</span>}
        {items.map((it, i) => (
          <span key={it.label} className="row" style={{ gap: 8 }}>
            <i style={{ width: 10, height: 10, borderRadius: 3, background: COLORS[i % COLORS.length], display: "inline-block" }} />
            <span style={{ flex: 1 }}>{it.label}</span>
            <b>{fmt(it.value)}</b>
            <span className="muted" style={{ width: 44, textAlign: "right" }}>{total ? Math.round((it.value / total) * 100) : 0}%</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function HBars({ items, color = "var(--primary)", format = fmt }: { items: { label: string; value: number }[]; color?: string; format?: (n: number) => string }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  if (!items.length) return <div className="muted">No data yet</div>;
  return (
    <div className="bars">
      {items.map((it) => (
        <div className="hbar" key={it.label}>
          <div className="t"><span>{it.label}</span><b>{format(it.value)}</b></div>
          <div className="tr"><i style={{ width: `${(it.value / max) * 100}%`, background: color }} /></div>
        </div>
      ))}
    </div>
  );
}

export function Funnel({ steps }: { steps: { step: string; n: number }[] }) {
  const max = Math.max(steps[0]?.n ?? 1, 1);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {steps.map((s, i) => {
        const prev = i ? steps[i - 1].n : s.n;
        return (
          <div key={s.step}>
            <div className="row sp" style={{ fontSize: 13, marginBottom: 4 }}>
              <span>{s.step}</span>
              <span><b>{fmt(s.n)}</b> <span className="muted">· {Math.round((s.n / max) * 100)}%{i ? ` · ${prev ? Math.round((s.n / prev) * 100) : 0}% of prev` : ""}</span></span>
            </div>
            <div style={{ height: 26, borderRadius: 999, background: "var(--surface-container-high)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${Math.max((s.n / max) * 100, s.n ? 2 : 0)}%`, borderRadius: 999, background: `color-mix(in srgb, var(--primary) ${100 - i * 11}%, #8fb0f0)` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Heatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(...grid.flat(), 1);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return (
    <div className="heat">
      <span />
      {Array.from({ length: 24 }, (_, h) => (
        <span key={h} style={{ textAlign: "center" }}>{h % 6 === 0 ? h : ""}</span>
      ))}
      {grid.map((row, d) => (
        <Row2 key={d} label={days[d]} row={row} max={max} />
      ))}
    </div>
  );
}
function Row2({ label, row, max }: { label: string; row: number[]; max: number }) {
  return (
    <>
      <span>{label}</span>
      {row.map((v, h) => (
        <i key={h} title={`${label} ${h}:00 UTC — ${v} events`} style={{ opacity: v ? 0.12 + (v / max) * 0.88 : 0.06 }} />
      ))}
    </>
  );
}
