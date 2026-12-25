import Constants from "expo-constants";
import { FOSS, GITHUB_REPO } from "./config";

export interface RepoInfo {
  stars: number;
  forks: number;
  issues: number;
  description: string | null;
  license: string | null;
  pushedAt: string;
}

export interface ReleaseInfo {
  version: string;
  name: string;
  notes: string;
  url: string;
  apkUrl: string | null;
  publishedAt: string;
}

export const APP_VERSION = Constants.expoConfig?.version ?? "1.0.0";

const gh = async <T,>(path: string): Promise<T> => {
  const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}${path}`, { headers: { Accept: "application/vnd.github+json" } });
  if (!r.ok) throw new Error(r.status === 404 ? "Repository or release not found" : r.status === 403 ? "GitHub rate limit reached, try later" : `GitHub error ${r.status}`);
  return r.json() as Promise<T>;
};

export async function fetchRepo(): Promise<RepoInfo> {
  const j = await gh<any>("");
  return {
    stars: j.stargazers_count,
    forks: j.forks_count,
    issues: j.open_issues_count,
    description: j.description,
    license: j.license?.spdx_id ?? null,
    pushedAt: j.pushed_at,
  };
}

export async function fetchLatestRelease(): Promise<ReleaseInfo> {
  const j = await gh<any>("/releases/latest");
  const apk = (j.assets as any[] | undefined)?.find((a) => {
    const name = String(a.name).toLowerCase();
    return name.endsWith(".apk") && name.includes("foss") === FOSS; // each build updates to its own kind
  });
  return {
    version: String(j.tag_name).replace(/^v/i, ""),
    name: j.name || j.tag_name,
    notes: j.body ?? "",
    url: j.html_url,
    apkUrl: apk?.browser_download_url ?? null,
    publishedAt: j.published_at,
  };
}

/** True when `latest` is a higher semver than `current` (ignores pre-release suffixes). */
export function isNewer(latest: string, current: string): boolean {
  const n = (v: string) => v.split("-")[0].split(".").map((x) => parseInt(x, 10) || 0);
  const a = n(latest);
  const b = n(current);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

export const compactNumber = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
