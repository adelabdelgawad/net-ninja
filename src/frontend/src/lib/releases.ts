// GitHub release lookup shared by the About page and the top bar update status.

export interface GitHubRelease {
  tag_name: string;
  name: string;
  body: string;
  published_at: string;
  html_url: string;
  assets: Array<{
    name: string;
    browser_download_url: string;
  }>;
}

const GITHUB_REPO = 'adelabdelgawad/net-ninja';

/** Strip leading 'v' and parse semver into [major, minor, patch] */
function parseSemver(v: string): number[] {
  return v.replace(/^v/, '').split('.').map(Number);
}

/** Returns true if a > b */
function isNewerVersion(a: string, b: string): boolean {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) > (pb[i] ?? 0)) return true;
    if ((pa[i] ?? 0) < (pb[i] ?? 0)) return false;
  }
  return false;
}

/** Fetch all releases newer than currentVersion from GitHub */
export async function fetchNewerReleases(currentVersion: string): Promise<GitHubRelease[]> {
  const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=50`);
  if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
  const all: GitHubRelease[] = await res.json();
  return all.filter(r => !r.tag_name.includes('draft') && isNewerVersion(r.tag_name, currentVersion));
}
