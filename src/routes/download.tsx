import { createFileRoute, Link, useLoaderData } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, Download, Github, Monitor, Router, Smartphone } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useI18n, useT } from "@/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";
import { canonical, softwareApplicationSchema, breadcrumbSchema, jsonLd, organizationSchema } from "@/lib/seo";
import { useLocalePrefix } from "@/lib/locale-link";
import { getLatestReleaseFn } from "@/lib/releases.functions";
import { splitReleaseNotes } from "@/lib/releases";
import type { ReleaseInfo } from "@/lib/releases";

export const Route = createFileRoute("/download")({
  loader: () => getLatestReleaseFn(),
  head: () => ({
    meta: [
      { title: "下载 AirLane — 跨平台网络编排客户端" },
      {
        name: "description",
        content:
          "下载 AirLane 客户端，支持 Windows、macOS、Linux、Android、iOS 与 OpenWrt 路由器。基于 sing-box 的现代网络编排平台。",
      },
      {
        property: "og:title",
        content: "下载 AirLane — 跨平台网络编排客户端",
      },
      {
        property: "og:description",
        content:
          "支持 Windows、macOS、Linux、Android、iOS 与 OpenWrt 路由器。基于 sing-box 的现代网络编排平台。",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonical("/download") },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "下载 AirLane — 跨平台网络编排客户端" },
      {
        name: "twitter:description",
        content:
          "支持 Windows、macOS、Linux、Android、iOS 与 OpenWrt 路由器。基于 sing-box 的现代网络编排平台。",
      },
      { name: "twitter:image", content: canonical("/brand/og-image.png") },
    ],
    links: [
      { rel: "canonical", href: canonical("/download") },
      { rel: "alternate", hrefLang: "zh-CN", href: canonical("/download") },
      { rel: "alternate", hrefLang: "en", href: canonical("/en/download") },
      { rel: "alternate", hrefLang: "x-default", href: canonical("/download") },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: jsonLd([
          organizationSchema(),
          softwareApplicationSchema(),
          breadcrumbSchema([
            { name: "首页", url: canonical("/") },
            { name: "下载", url: canonical("/download") },
          ]),
        ]),
      },
    ],
  }),
  component: DownloadPage,
});

function formatSize(bytes: number) {
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export function DownloadPage() {
  const t = useT();
  const locale = useI18n().locale;
  const lp = useLocalePrefix();
  const loaderData = useLoaderData({ strict: false }) as
    | { release: ReleaseInfo; android: ReleaseInfo; primaryId: string }
    | undefined;
  const release = loaderData?.release;
  const android = loaderData?.android;
  const primaryId = loaderData?.primaryId ?? "github";
  const notes = release?.body
    ? splitReleaseNotes(release.body, locale.startsWith("zh") ? "zh" : "en")
    : "";
  // Android builds ship on two release lines: the dedicated android-v*
  // prereleases and full-platform betas (e.g. v1.0.10-beta carries an apk).
  // The card uses whichever line currently ships the newest APK.
  const androidSrc =
    [release, android]
      .filter(
        (r): r is ReleaseInfo =>
          !!r && r.assets.some((a) => /\.apk$/i.test(a.name)),
      )
      .sort(
        (a, b) => Date.parse(b.published_at) - Date.parse(a.published_at),
      )[0] ?? android;
  const androidNotes =
    androidSrc === android && android?.body
      ? splitReleaseNotes(android.body, locale.startsWith("zh") ? "zh" : "en")
      : "";

  // Map release assets to platform cards by file extension — new platform
  // builds appear automatically as soon as GitHub ships them.
  const platformAssetMatch: Record<string, RegExp> = {
    Windows: /\.(exe|msi)$/i,
    macOS: /\.(dmg|pkg)$/i,
    Linux: /\.(appimage|deb|rpm|flatpak)$/i,
    Android: /^(?!.*openwrt).*\.apk$/i,
    OpenWRT: /openwrt.*\.(ipk|apk)$/i,
    iOS: /\.ipa$/i,
  };

  const platforms: {
    name: string;
    arch: string;
    icon: LucideIcon;
    status: string;
    link?: string;
    linkLabel?: string;
  }[] = [
    {
      name: "Windows",
      arch: t("pages.download.platform.windows.arch"),
      icon: Monitor,
      status: t("pages.download.status.preview"),
    },
    {
      name: "macOS",
      arch: t("pages.download.platform.macos.arch"),
      icon: Monitor,
      status: t("pages.download.status.preview"),
    },
    {
      name: "Linux",
      arch: t("pages.download.platform.linux.arch"),
      icon: Monitor,
      status: t("pages.download.status.developing"),
    },
    {
      name: "Android",
      arch: t("pages.download.platform.android.arch"),
      icon: Smartphone,
      status: t("pages.download.status.developing"),
    },
    {
      name: "OpenWRT",
      arch: "aarch64 / armv7 / x86_64",
      icon: Router,
      status: t("pages.download.status.developing"),
    },
    {
      name: "iOS",
      arch: t("pages.download.platform.ios.arch"),
      icon: Smartphone,
      status: t("pages.download.platform.ios.arch"),
      link: "https://testflight.apple.com/join/8zT3f2ps",
      linkLabel: t("pages.download.action.testflight"),
    },
  ];

  return (
    <div className="min-h-screen bg-background font-sans antialiased">
      <header className="max-w-6xl mx-auto px-6 pt-7 flex items-center justify-between">
        <Link
          to={lp || "/"}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="size-4" />
          {t("pages.download.back")}
        </Link>
        <LanguageSwitcher />
      </header>

      <main className="max-w-3xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/5 px-3 py-1.5 font-mono text-xs text-brand mb-4">
            <Download className="size-3.5" />
            {t("pages.download.badge")}
          </div>
          <h1 className="font-display text-4xl md:text-5xl tracking-tight text-foreground">
            {t("pages.download.title")}
          </h1>
          <p className="mt-4 text-muted-foreground">
            {t("pages.download.subtitle")}
          </p>
        </div>

        {release && (
          <p className="text-center text-xs font-mono text-muted-foreground mb-6">
            {t("pages.download.version", { v: release.tag_name })}
            {" · "}
            {new Date(release.published_at).toLocaleDateString()}
            {release.prerelease && (
              <>
                {" · "}
                <span className="text-brand font-semibold">Beta</span>
              </>
            )}
          </p>
        )}

        <div className="space-y-4">
          {platforms.map((p) => {
            const src = p.name === "Android" ? androidSrc : release;
            const assets =
              src?.assets.filter((a) =>
                platformAssetMatch[p.name]?.test(a.name),
              ) ?? [];
            return (
              <div
                key={p.name}
                className="rounded-2xl border border-border bg-card/60 p-5 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="size-11 rounded-2xl bg-brand/15 grid place-items-center text-brand">
                      <p.icon className="size-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg text-foreground">{p.name}</h3>
                      <p className="text-sm text-muted-foreground">{p.arch}</p>
                    </div>
                  </div>
                  {p.name === "Android" && assets.length > 0 && androidSrc && (
                    <span className="text-xs font-mono text-muted-foreground text-right">
                      {androidSrc.tag_name.replace(/^(android-|v)/, "")}
                      {(androidSrc.prerelease ||
                        androidSrc.tag_name.startsWith("android-")) && (
                        <>
                          {" · "}
                          <span className="text-brand font-semibold">Beta</span>
                        </>
                      )}
                    </span>
                  )}
                  {assets.length === 0 &&
                    (p.link ? (
                      <a
                        href={p.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 rounded-full bg-gradient-brand text-cream text-sm font-semibold px-5 py-2 hover:brightness-105 transition inline-flex items-center gap-2"
                      >
                        <Download className="size-4" />
                        {p.linkLabel}
                      </a>
                    ) : (
                      <span className="block text-xs font-mono text-muted-foreground">
                        {p.status}
                      </span>
                    ))}
                </div>
                {assets.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {assets.map((a) => (
                      <div
                        key={a.name}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-mono text-sm text-foreground">{a.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatSize(a.size)}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                            {a.mirrors.map((m, i) => (
                              <a
                                key={m.id}
                                href={m.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs underline underline-offset-2 text-muted-foreground hover:text-foreground"
                              >
                                {t("pages.download.channelLabel", { n: i + 1 })}
                              </a>
                            ))}
                          </div>
                        </div>
                        <a
                          href={
                            a.mirrors.find((m) => m.id === primaryId)?.url ??
                            a.browser_download_url
                          }
                          className="shrink-0 rounded-full bg-gradient-brand text-cream text-sm font-semibold px-5 py-2 hover:brightness-105 transition inline-flex items-center gap-2"
                        >
                          <Download className="size-4" />
                          {t("pages.download.action.download")}
                        </a>
                      </div>
                    ))}
                    <p className="text-xs text-muted-foreground">
                      {t("pages.download.mirrorHint")}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {notes ? (
          <section className="mt-10 rounded-2xl border border-border bg-card/60 p-6 shadow-card">
            <h2 className="flex items-center gap-3 font-display text-xl text-foreground">
              {t("pages.download.releaseNotes")}
              <span className="font-mono text-xs font-normal text-muted-foreground">
                {release?.tag_name}
                {release?.prerelease && " · Beta"}
              </span>
            </h2>
            <div className="markdown-body mt-4">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{notes}</ReactMarkdown>
            </div>
          </section>
        ) : null}

        {androidNotes ? (
          <section className="mt-4 rounded-2xl border border-border bg-card/60 p-6 shadow-card">
            <h2 className="flex items-center gap-3 font-display text-xl text-foreground">
              {t("pages.download.releaseNotes")}
              <span className="font-mono text-xs font-normal text-muted-foreground">
                {android?.tag_name} · Beta
              </span>
            </h2>
            <div className="markdown-body mt-4">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{androidNotes}</ReactMarkdown>
            </div>
          </section>
        ) : null}

        <div className="mt-10 rounded-2xl border border-primary/30 bg-primary/5 px-6 py-5 text-center">
          <p className="text-sm text-muted-foreground">
            {t("pricing.downloadHint")}{" "}
            <Link
              to={`${lp}/pricing`}
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              {t("nav.pricing")} →
            </Link>
          </p>
        </div>

        <div className="mt-8 text-center">
          <a
            href="https://github.com/MirrorGroup/AirLane-releases"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition"
          >
            <Github className="size-4" />
            {t("pages.download.github")}
          </a>
        </div>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <Link to={lp || "/"} className="hover:text-foreground transition">
          © 2025 AirLane
        </Link>
      </footer>
    </div>
  );
}
