"use client";

import { useEffect, useState } from "react";
import { Card, Header, Pill, type Api } from "./kit";

export default function System({ api }: { api: Api }) {
  const [a, setA] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => void api("/api/admin/analytics?days=7").then(setA).catch((e) => setErr(e.message)), [api]);
  const s = a?.system;
  const row = (label: string, ok: boolean, yes: string, no: string) => (<><span>{label}</span><span><Pill tone={ok ? "ok" : "bad"}>{ok ? yes : no}</Pill></span></>);
  return (
    <>
      <Header title="System" sub="Server configuration and health" />
      {err ? <div className="ad-err">{err}</div> : null}
      {!s ? <p className="ad-none">Loading…</p> : (
        <div className="ad-grid wide">
          <Card title="Services">
            <div className="ad-kv">
              {row("AI (NVIDIA)", s.nvidia, "Configured", "Missing key")}
              {row("Razorpay", s.razorpay, "Configured", "Missing keys")}
              {row("Dev billing", s.fakeBilling, "On", "Off")}
            </div>
          </Card>
          <Card title="Runtime">
            <div className="ad-kv">
              <span>Database</span><span>{s.db}</span>
              <span>AI model</span><span className="ad-mono">{s.model}</span>
              <span>Node</span><span>{s.node}</span>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
