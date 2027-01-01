import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Check, ShieldCheck, Zap } from "lucide-react";

import { LanguageSwitcher } from "@/components/language-switcher";
import { SiteMobileMenu } from "@/components/site-mobile-menu";
import { useT } from "@/i18n";
import { useLocalePrefix } from "@/lib/locale-link";
import { startProCheckout } from "@/lib/checkout";
import { canonical, breadcrumbSchema, jsonLd, organizationSchema } from "@/lib/seo";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    links: [{ rel: "canonical", href: canonical("/pricing") }],
    meta: [
      { title: "AirLane 定价：Free 免费版 vs Pro 终身会员" },
      {
        name: "description",
        content:
          "AirLane 本地功能永久免费。Pro 终身会员 $5.99 解锁 10 台设备、15 个配置模板、10 个云备份——一次买断，无订阅。",
      },
      { property: "og:title", content: "AirLane 定价：Free vs Pro 终身会员" },
      {
        property: "og:description",
        content:
          "本地功能永久免费。Pro 终身 $5.99：10 设备 / 15 模板 / 10 云备份，一次买断。",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonical("/pricing") },
      { property: "og:image", content: canonical("/brand/og-image.png") },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "AirLane 定价：Free vs Pro 终身会员" },
      {
        name: "twitter:description",
        content: "本地功能永久免费，Pro 终身 $5.99 一次买断。",
      },
    ],
    scripts: [
      jsonLd(organizationSchema()),
      jsonLd(breadcrumbSchema([{ name: "Pricing", url: canonical("/pricing") }])),
    ],
  }),
  component: PricingPage,
});

const FREE_FEATS = ["pricing.feat.devices2", "pricing.feat.templates2", "pricing.feat.backups2"];
const PRO_FEATS = [
  "pricing.feat.poolFilter",
  "pricing.feat.loadBalance",
  "pricing.feat.devices10",
  "pricing.feat.templates15",
  "pricing.feat.backups10",
  "pricing.feat.support",
];

export function PricingPage() {
  const t = useT();
  const lp = useLocalePrefix();
  const [busy, setBusy] = useState(false);

  async function buy() {
    setBusy(true);
    try {
      const r = await startProCheckout();
      if (r.error === "already_lifetime") toast(t("pro.err.already"));
      else if (r.error) toast.error(t("pro.err.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative min-h-screen bg-background font-sans antialiased">
      <div className="aurora-layer pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link to={lp || "/"} aria-label="AirLane">
          <img src="/brand/lockup-on-light.svg" alt="AirLane" className="h-8 w-auto" />
        </Link>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <Link
            to={`${lp}/download`}
            className="hidden sm:inline-flex rounded-full bg-ink text-cream text-sm font-semibold px-5 py-2.5 shadow-card hover:bg-ink/90 transition shine"
          >
            {t("nav.download")}
          </Link>
          <SiteMobileMenu />
        </div>
      </header>

      <section className="relative z-10 mx-auto max-w-4xl px-6 pb-24 pt-10 text-center">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          {t("pricing.title")}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
          {t("pricing.sub")}
        </p>

        <div className="mx-auto mt-12 grid gap-6 text-left sm:grid-cols-2">
          {/* Free */}
          <div className="rounded-3xl border border-border bg-card p-8 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Free
            </p>
            <p className="mt-3 font-display text-4xl font-semibold text-foreground">$0</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("pricing.free.forever")}</p>
            <ul className="mt-6 space-y-3">
              {FREE_FEATS.map((k) => (
                <li key={k} className="flex items-start gap-2.5 text-sm text-foreground">
                  <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  {t(k)}
                </li>
              ))}
            </ul>
            <Link
              to={`${lp}/download`}
              className="mt-8 inline-flex w-full items-center justify-center rounded-full border border-input px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-accent transition"
            >
              {t("pricing.free.cta")}
            </Link>
          </div>

          {/* Pro */}
          <div className="relative rounded-3xl border border-primary/40 bg-card p-8 shadow-lg ring-1 ring-primary/20">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
              {t("pricing.pro.badge")}
            </span>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-primary">
              <Zap className="size-4" /> Pro
            </p>
            <p className="mt-3 flex items-baseline gap-3">
              <span className="font-display text-4xl font-semibold text-foreground">$5.99</span>
              <span className="text-lg text-muted-foreground line-through">$9.99</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{t("pricing.pro.onetime")}</p>
            <ul className="mt-6 space-y-3">
              {PRO_FEATS.map((k) => (
                <li key={k} className="flex items-start gap-2.5 text-sm text-foreground">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                  {t(k)}
                </li>
              ))}
            </ul>
            <button
              onClick={buy}
              disabled={busy}
              className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition disabled:opacity-60"
            >
              {t("pricing.pro.cta")}
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              {t("pricing.pro.note")}
            </p>
          </div>
        </div>

        <p className="mt-10 text-sm text-muted-foreground">
          {t("pricing.redeemHint")}{" "}
          <Link to="/redeem" className="font-medium text-primary underline-offset-4 hover:underline">
            {t("pricing.redeemLink")}
          </Link>
        </p>
      </section>
    </main>
  );
}
