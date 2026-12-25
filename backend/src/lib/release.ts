export const GITHUB_REPO = process.env.GITHUB_REPO ?? "nitheeshdr/openwidget-ai";

export interface LatestRelease {
  version: string;
  tag: string;
  publishedAt: string;
  notes: string;
  page: string;
  apk: { name: string; size: number; url: string; api: string } | null;
}

const headers = (accept = "application/vnd.github+json"): HeadersInit => ({
  Accept: accept,
  "User-Agent": "openwidget-backend",
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
});

/** The newest GitHub release and its APK. Cached for 5 minutes. Set GITHUB_TOKEN if the repository is private. */
export async function latestRelease(): Promise<LatestRelease | null> {
  try {
    const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers: headers(), next: { revalidate: 300 } });
    if (!r.ok) return null;
    const j = await r.json();
    const a = (j.assets as any[] | undefined)?.find((x) => /\.apk$/i.test(x.name) && !/foss/i.test(x.name)); // the standard build
    return {
      version: String(j.tag_name).replace(/^v/i, ""),
      tag: j.tag_name,
      publishedAt: j.published_at,
      notes: j.body ?? "",
      page: j.html_url,
      apk: a ? { name: a.name, size: a.size, url: a.browser_download_url, api: a.url } : null,
    };
  } catch {
    return null;
  }
}

/** Streams a release asset through the server (needed when the repository is private). */
export async function fetchAsset(apiUrl: string) {
  return fetch(apiUrl, { headers: headers("application/octet-stream"), redirect: "follow" });
}
