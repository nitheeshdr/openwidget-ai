export default async function Done({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", textAlign: "center", padding: 24 }}>
      <div>
        <h1 style={{ fontSize: 32 }}>{ok === "0" ? "Checkout cancelled" : "All set"}</h1>
        <p style={{ color: "var(--ink-3)", marginTop: 8 }}>Return to the OpenWidget AI app. Your plan updates automatically.</p>
      </div>
    </main>
  );
}
