export default async function Done({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  return (
    <main style={{ fontFamily: "system-ui", display: "grid", placeItems: "center", minHeight: "100vh", textAlign: "center", padding: 24 }}>
      <div>
        <div style={{ fontSize: 64 }}>{ok === "0" ? "↩️" : "🎉"}</div>
        <h1>{ok === "0" ? "Checkout cancelled" : "All set!"}</h1>
        <p>Return to the OpenWidget AI app. Your plan updates automatically.</p>
      </div>
    </main>
  );
}
