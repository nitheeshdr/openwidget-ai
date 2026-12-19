"use client";

import type { ReactNode } from "react";

export type Api = (path: string, init?: RequestInit) => Promise<any>;
export const SYM: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };
export const inr = (n: number | undefined, c = "INR") => `${SYM[c] ?? ""}${Math.round((n ?? 0) * 100) / 100}`;
export const when = (d?: string | Date) => (d ? new Date(d).toLocaleString() : "–");
export const day = (d?: string | Date) => (d ? new Date(d).toLocaleDateString() : "–");

export function Stat({ label, value, delta }: { label: string; value: string | number; delta?: { cur: number; prev: number } }) {
  const pct = delta && delta.prev ? Math.round(((delta.cur - delta.prev) / delta.prev) * 100) : null;
  return (
    <div className="ad-card ad-stat">
      <div className="l">{label}</div>
      <div className="v">{value}</div>
      {pct !== null ? <div className={`d ${pct >= 0 ? "up" : "down"}`}>{pct >= 0 ? "+" : ""}{pct}% vs previous</div> : null}
    </div>
  );
}

export function Pill({ tone, children }: { tone?: "ok" | "bad"; children: ReactNode }) {
  return <span className={`ad-pill ${tone ?? ""}`}>{children}</span>;
}

export function Card({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="ad-card">
      {title || action ? (
        <div className="ad-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          {title ? <h3 style={{ margin: 0 }}>{title}</h3> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Bars({ rows, value, label }: { rows: any[]; value: (r: any) => number; label: (r: any) => string }) {
  if (!rows.length) return <p className="ad-none">No data yet</p>;
  const max = Math.max(1, ...rows.map(value));
  return (
    <>
      <div className="ad-bars">
        {rows.map((r, i) => (
          <i key={i} title={`${label(r)}: ${value(r)}`} style={{ height: `${(value(r) / max) * 100}%` }} />
        ))}
      </div>
      <div className="ad-axis"><span>{label(rows[0])}</span><span>{label(rows[rows.length - 1])}</span></div>
    </>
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
