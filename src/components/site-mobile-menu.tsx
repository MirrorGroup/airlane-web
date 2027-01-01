import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Download, Menu, X } from "lucide-react";
import { useT } from "@/i18n";
import { useLocalePrefix } from "@/lib/locale-link";

export function SiteMobileMenu() {
  const t = useT();
  const lp = useLocalePrefix();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, { passive: true });
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Menu"
        className="inline-flex items-center justify-center rounded-full border border-ink/15 bg-white/70 p-2 text-muted-foreground hover:text-foreground transition"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      {open ? (
        <div className="fixed inset-x-0 top-16 z-50 border-b border-ink/10 bg-cream/95 backdrop-blur-xl shadow-[0_20px_40px_-20px_oklch(0.3_0.02_70/0.35)]">
          <nav className="max-w-6xl mx-auto px-6 py-3 flex flex-col text-[15px] font-medium">
            <Link to={lp || "/"} hash="features" onClick={close} className="py-3.5 border-b border-ink/8">
              {t("nav.features")}
            </Link>
            <Link to={`${lp}/migrate`} onClick={close} className="py-3.5 border-b border-ink/8">
              {t("home.header.nav.migration")}
            </Link>
            <Link to={`${lp}/docs`} onClick={close} className="py-3.5 border-b border-ink/8">
              {t("nav.docs")}
            </Link>
            <Link to={`${lp}/blog`} onClick={close} className="py-3.5 border-b border-ink/8">
              {t("nav.blog")}
            </Link>
            <Link to={`${lp}/pricing`} onClick={close} className="py-3.5 border-b border-ink/8">
              {t("nav.pricing")}
            </Link>
            <Link to="/account" onClick={close} className="py-3.5 border-b border-ink/8">
              {t("nav.account")}
            </Link>
            <Link
              to={`${lp}/download`}
              onClick={close}
              className="my-3 inline-flex items-center justify-center gap-2 rounded-full bg-ink text-cream font-semibold px-5 py-3"
            >
              <Download className="size-4" />
              {t("nav.download")}
            </Link>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
