import { NextResponse } from "next/server";
import { countClick } from "@/lib/clicks";
import { fetchAsset, latestRelease } from "@/lib/release";

export const dynamic = "force-dynamic";

/** /download always serves the APK from the newest GitHub release. */
export async function GET(req: Request) {
  const rel = await latestRelease();
  if (!rel?.apk) return NextResponse.json({ error: "No release is published yet." }, { status: 404 });
  countClick(req, "apk");
  if (!process.env.GITHUB_TOKEN) return NextResponse.redirect(rel.apk.url, 302); // public repository: GitHub serves it directly
  const upstream = await fetchAsset(rel.apk.api);
  if (!upstream.ok || !upstream.body) return NextResponse.json({ error: "Couldn't fetch the release file." }, { status: 502 });
  return new Response(upstream.body, {
    headers: {
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Disposition": `attachment; filename="${rel.apk.name}"`,
      ...(rel.apk.size ? { "Content-Length": String(rel.apk.size) } : {}),
      "Cache-Control": "public, max-age=300",
    },
  });
}
