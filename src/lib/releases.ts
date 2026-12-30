// Release metadata source for the download page and the client update check.
// Facts live in the public MirrorGroup/AirLane-releases repo; this module
// caches the GitHub API response (anonymous limit is 60 req/hour/IP) and
// rewrites asset URLs to our own mirror path. The mirror endpoint only
// issues a 302 — it must never stream bytes through Vercel again (a few
// hundred installer downloads burned the 10 GB Hobby origin-transfer
// quota and got the whole site paused).

const UPSTREAM =
  "https://api.github.com/repos/MirrorGroup/AirLane-releases/releases/latest";
// Android ships as a separate prerelease line tagged android-v*. The
// /latest endpoint skips prereleases, so the download page lists recent
// releases and picks the newest android-* one.
const LIST_UPSTREAM =
  "https://api.github.com/repos/MirrorGroup/AirLane-releases/releases?per_page=20";
export const RELEASES_REPO = "https://github.com/MirrorGroup/AirLane-releases";
export const MIRROR_BASE = "https://www.airlane.cloud";
export const MIRROR_PATH = "/api/releases/download/";

const CACHE_TTL_MS = 10 * 60 * 1000;

export type MirrorChannel = {
  id: "ghproxy" | "github" | "r2" | "vercel";
  url: string;
};

export type ReleaseAsset = {
  name: string;
  size: number;
  /** Mirror URL on airlane.cloud — what clients and the page should use. */
  browser_download_url: string;
  /** Original GitHub URL, kept as a fallback link. */
  github_url: string;
  /** Download channels in preference order: GHProxy → GitHub → R2 → Vercel. */
  mirrors: MirrorChannel[];
};

const GHPROXY_BASE = process.env["GHPROXY_BASE"] ?? "https://gh-proxy.com/";
// Public R2 bucket URL (airlane-releases). Override via env if the
// bucket URL changes; the r2 channel is only advertised while set.
const R2_MIRROR_BASE =
  process.env["R2_MIRROR_BASE"] ??
  "https://pub-3e3ada99d7284002a3dcc5c7a30e1ef9.r2.dev";

export function ghProxyUrl(githubUrl: string): string {
  return `${GHPROXY_BASE}${githubUrl}`;
}

export function r2Url(name: string): string | null {
  return R2_MIRROR_BASE
    ? `${R2_MIRROR_BASE.replace(/\/$/, "")}/${name}`
    : null;
}

function buildMirrors(name: string, githubUrl: string): MirrorChannel[] {
  const mirrors: MirrorChannel[] = [
    { id: "ghproxy", url: ghProxyUrl(githubUrl) },
    { id: "github", url: githubUrl },
  ];
  const r2 = r2Url(name);
  if (r2) mirrors.push({ id: "r2", url: r2 });
  mirrors.push({ id: "vercel", url: `${MIRROR_BASE}${MIRROR_PATH}${name}` });
  return mirrors;
}

export type ReleaseInfo = {
  tag_name: string;
  name: string;
  published_at: string;
  html_url: string;
  body: string;
  prerelease: boolean;
  assets: ReleaseAsset[];
};

// Last-resort data so the download page never breaks if GitHub is down
// and the cache is cold. Mirrors the newest release line on GitHub.
const FALLBACK: ReleaseInfo = {
  tag_name: "v1.0.12-beta",
  name: "Airlane v1.0.12 Beta",
  published_at: "2026-12-29T17:34:14Z",
  html_url: `${RELEASES_REPO}/releases/tag/v1.0.12-beta`,
  body: "",
  prerelease: false,
  assets: [
    {
      name: "Airlane_1.0.12_universal.dmg",
      size: 77.1 * 1024 * 1024,
      browser_download_url: `${MIRROR_BASE}${MIRROR_PATH}Airlane_1.0.12_universal.dmg`,
      github_url: `${RELEASES_REPO}/releases/download/v1.0.12-beta/Airlane_1.0.12_universal.dmg`,
      mirrors: buildMirrors(
        "Airlane_1.0.12_universal.dmg",
        `${RELEASES_REPO}/releases/download/v1.0.12-beta/Airlane_1.0.12_universal.dmg`,
      ),
    },
    {
      name: "Airlane_1.0.12_x64-setup.exe",
      size: 27.3 * 1024 * 1024,
      browser_download_url: `${MIRROR_BASE}${MIRROR_PATH}Airlane_1.0.12_x64-setup.exe`,
      github_url: `${RELEASES_REPO}/releases/download/v1.0.12-beta/Airlane_1.0.12_x64-setup.exe`,
      mirrors: buildMirrors(
        "Airlane_1.0.12_x64-setup.exe",
        `${RELEASES_REPO}/releases/download/v1.0.12-beta/Airlane_1.0.12_x64-setup.exe`,
      ),
    },
    {
      name: "Airlane_1.0.12_x64_en-US.msi",
      size: 37.3 * 1024 * 1024,
      browser_download_url: `${MIRROR_BASE}${MIRROR_PATH}Airlane_1.0.12_x64_en-US.msi`,
      github_url: `${RELEASES_REPO}/releases/download/v1.0.12-beta/Airlane_1.0.12_x64_en-US.msi`,
      mirrors: buildMirrors(
        "Airlane_1.0.12_x64_en-US.msi",
        `${RELEASES_REPO}/releases/download/v1.0.12-beta/Airlane_1.0.12_x64_en-US.msi`,
      ),
    },
    {
      name: "Airlane_1.0.12_amd64.deb",
      size: 36.2 * 1024 * 1024,
      browser_download_url: `${MIRROR_BASE}${MIRROR_PATH}Airlane_1.0.12_amd64.deb`,
      github_url: `${RELEASES_REPO}/releases/download/v1.0.12-beta/Airlane_1.0.12_amd64.deb`,
      mirrors: buildMirrors(
        "Airlane_1.0.12_amd64.deb",
        `${RELEASES_REPO}/releases/download/v1.0.12-beta/Airlane_1.0.12_amd64.deb`,
      ),
    },
  ],
};

// Fallback for the Android line (prerelease, tagged android-v*) — keeps
// the APK card populated if GitHub is down and the cache is cold.
const ANDROID_FALLBACK: ReleaseInfo = {
  tag_name: "android-v1.0.10",
  name: "Airlane Android v1.0.10 Beta",
  published_at: "2026-12-27T15:30:00Z",
  html_url: `${RELEASES_REPO}/releases/tag/android-v1.0.10`,
  body: "",
  prerelease: true,
  assets: [
    {
      name: "airlane-v1.0.10-arm64.apk",
      size: 67344890,
      browser_download_url: `${MIRROR_BASE}${MIRROR_PATH}airlane-v1.0.10-arm64.apk`,
      github_url: `${RELEASES_REPO}/releases/download/android-v1.0.10/airlane-v1.0.10-arm64.apk`,
      mirrors: buildMirrors(
        "airlane-v1.0.10-arm64.apk",
        `${RELEASES_REPO}/releases/download/android-v1.0.10/airlane-v1.0.10-arm64.apk`,
      ),
    },
  ],
};

let cache: { data: ReleaseInfo; at: number } | null = null;
let inflight: Promise<ReleaseInfo> | null = null;
let newestCache: { data: ReleaseInfo; at: number } | null = null;
let newestInflight: Promise<ReleaseInfo> | null = null;
let androidCache: { data: ReleaseInfo; at: number } | null = null;
let androidInflight: Promise<ReleaseInfo> | null = null;

type RawRelease = {
  tag_name: string;
  name: string;
  published_at: string;
  html_url: string;
  body?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: { name: string; size: number; browser_download_url: string }[];
};

function mapRelease(raw: RawRelease): ReleaseInfo {
  return {
    tag_name: raw.tag_name,
    name: raw.name,
    published_at: raw.published_at,
    html_url: raw.html_url,
    body: raw.body ?? "",
    prerelease: raw.prerelease ?? false,
    assets: (raw.assets ?? []).map((a) => ({
      name: a.name,
      size: a.size,
      browser_download_url: `${MIRROR_BASE}${MIRROR_PATH}${a.name}`,
      github_url: a.browser_download_url,
      mirrors: buildMirrors(a.name, a.browser_download_url),
    })),
  };
}

async function fetchUpstream(): Promise<ReleaseInfo> {
  const res = await fetch(UPSTREAM, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "airlane-web",
    },
  });
  if (!res.ok) throw new Error(`github ${res.status}`);
  return mapRelease(await res.json());
}

async function fetchAndroidUpstream(): Promise<ReleaseInfo> {
  const res = await fetch(LIST_UPSTREAM, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "airlane-web",
    },
  });
  if (!res.ok) throw new Error(`github ${res.status}`);
  const list = (await res.json()) as RawRelease[];
  const android = list.find(
    (r) => !r.draft && r.tag_name.startsWith("android-"),
  );
  if (!android) throw new Error("no android release");
  return mapRelease(android);
}

const CJK_RANGE = "\\u3400-\\u4dbf\\u4e00-\\u9fff";
const CJK_RE = new RegExp(`[${CJK_RANGE}]`);
const CJK_G = new RegExp(`[${CJK_RANGE}]`, "g");

/** zh-titled universal sections and their EN heading. */
const UNIVERSAL_HEAD_EN: Record<string, string> = {
  "校验": "Checksums",
  "校驗": "Checksums",
  "校验值": "Checksums",
  "哈希": "Checksums",
  "哈希值": "Checksums",
};

/** Pick the parts of a bilingual "## zh / ## en" release body for `lang`.
 *  Chinese-headed sections go to zh, ASCII-headed sections go to en, and
 *  sections that are almost entirely ASCII (e.g. the SHA-256 table) count
 *  as universal and are shown on both — with the heading translated. */
export function splitReleaseNotes(body: string, lang: "zh" | "en"): string {
  const sections = body.split(/(?=^## )/m).filter((s) => s.trim());
  const picked: string[] = [];
  for (const sec of sections) {
    const heading = sec.split("\n", 1)[0] ?? "";
    const headZh = CJK_RE.test(heading);
    const cjkCount = (sec.match(CJK_G) ?? []).length;
    if (lang === "zh") {
      if (headZh) picked.push(sec);
    } else if (!headZh) {
      picked.push(sec);
    } else if (cjkCount < 10) {
      const title = heading.replace(/^##\s*/, "").trim();
      const en = UNIVERSAL_HEAD_EN[title];
      picked.push(en ? sec.replace(heading, `## ${en}`) : sec);
    }
  }
  return picked.join("\n\n");
}

export async function getLatestRelease(): Promise<ReleaseInfo> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.data;
  if (!inflight) {
    inflight = fetchUpstream()
      .then((data) => {
        cache = { data, at: Date.now() };
        return data;
      })
      .catch(() => cache?.data ?? FALLBACK)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/**
 * Newest desktop release line for the download page — includes betas.
 * /latest skips prereleases, so this lists recent releases and picks the
 * newest non-draft one not on the android-* line. The client update check
 * (/api/releases/latest) deliberately keeps using getLatestRelease so
 * stable-channel installs are never offered a beta.
 */
export async function getNewestRelease(): Promise<ReleaseInfo> {
  if (newestCache && Date.now() - newestCache.at < CACHE_TTL_MS)
    return newestCache.data;
  if (!newestInflight) {
    newestInflight = (async () => {
      const res = await fetch(LIST_UPSTREAM, {
        headers: {
          accept: "application/vnd.github+json",
          "user-agent": "airlane-web",
        },
      });
      if (!res.ok) throw new Error(`github ${res.status}`);
      const list = (await res.json()) as RawRelease[];
      const newest = list.find(
        (r) => !r.draft && !r.tag_name.startsWith("android-"),
      );
      if (!newest) throw new Error("no release");
      return mapRelease(newest);
    })()
      .then((data) => {
        newestCache = { data, at: Date.now() };
        return data;
      })
      .catch(() => newestCache?.data ?? FALLBACK)
      .finally(() => {
        newestInflight = null;
      });
  }
  return newestInflight;
}

export async function getAndroidRelease(): Promise<ReleaseInfo> {
  if (androidCache && Date.now() - androidCache.at < CACHE_TTL_MS)
    return androidCache.data;
  if (!androidInflight) {
    androidInflight = fetchAndroidUpstream()
      .then((data) => {
        androidCache = { data, at: Date.now() };
        return data;
      })
      .catch(() => androidCache?.data ?? ANDROID_FALLBACK)
      .finally(() => {
        androidInflight = null;
      });
  }
  return androidInflight;
}

/** Resolve a mirror path segment back to an upstream GitHub asset URL.
 *  Only names published in the newest, latest-stable or android release
 *  are accepted — the mirror is not open-ended. */
export async function resolveAssetUrl(
  filename: string,
): Promise<{ url: string; size: number } | null> {
  const [newest, release, android] = await Promise.all([
    getNewestRelease(),
    getLatestRelease(),
    getAndroidRelease(),
  ]);
  const asset = [...newest.assets, ...release.assets, ...android.assets].find(
    (a) => a.name === filename,
  );
  return asset ? { url: asset.github_url, size: asset.size } : null;
}
