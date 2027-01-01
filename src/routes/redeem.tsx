import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Gift, Loader2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/i18n";

const PENDING_KEY = "airlane.redeem.code";

export const Route = createFileRoute("/redeem")({
  ssr: false,
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "兑换会员 | AirLane" },
    ],
  }),
  component: RedeemPage,
});

type Result =
  | { state: "idle" }
  | { state: "working" }
  | { state: "ok"; plan: string; until: string }
  | { state: "error"; key: string };

async function postRedeem(code: string): Promise<Result> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return { state: "error", key: "redeem.loginRequired" };
  const res = await fetch("/api/public/redeem", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${data.session.access_token}`,
    },
    body: JSON.stringify({ code }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    plan?: string;
    until?: string;
    error?: string;
  };
  if (body.ok) {
    return {
      state: "ok",
      plan: body.plan ?? "pro",
      until: (body.until ?? "").slice(0, 10),
    };
  }
  const key =
    {
      already_redeemed: "redeem.err.already",
      invalid_code: "redeem.err.invalid",
      code_revoked: "redeem.err.revoked",
      code_expired: "redeem.err.expired",
      code_exhausted: "redeem.err.exhausted",
      account_required: "redeem.err.accountRequired",
      unauthorized: "redeem.loginRequired",
    }[body.error ?? ""] ?? "redeem.err.generic";
  return { state: "error", key };
}

function RedeemPage() {
  const t = useT();
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result>({ state: "idle" });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const c = params.get("code");
    if (!c) return;
    setCode(c);
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setResult({ state: "working" });
        postRedeem(c).then(setResult);
      } else {
        // Stash the code so the account page can finish redemption once
        // the user signs in (covers email + OAuth paths alike).
        localStorage.setItem(PENDING_KEY, c);
        window.location.href = "/auth";
      }
    });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setResult({ state: "working" });
    setResult(await postRedeem(code));
  }

  return (
    <div className="min-h-screen bg-background font-sans antialiased grid place-items-center px-6">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-lg">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/15 text-brand">
            <Gift size={18} />
          </span>
          <h1 className="font-display text-xl font-semibold text-card-foreground">
            {t("redeem.title")}
          </h1>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{t("redeem.desc")}</p>

        <form onSubmit={handleSubmit} className="mt-6 flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t("redeem.placeholder")}
            className="min-w-0 flex-1 rounded-full border border-input bg-background px-4 py-2.5 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
          <button
            type="submit"
            disabled={result.state === "working" || !code.trim()}
            className="shrink-0 rounded-full bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-cream hover:brightness-105 transition disabled:opacity-60 inline-flex items-center gap-2"
          >
            {result.state === "working" && <Loader2 className="size-4 animate-spin" />}
            {t("redeem.submit")}
          </button>
        </form>

        {result.state === "ok" && (
          <div className="mt-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
            <p className="text-sm font-medium text-emerald-600">
              {t("redeem.success", { until: result.until })}
            </p>
            <Link
              to="/account"
              className="mt-3 inline-block text-sm font-semibold text-brand underline underline-offset-2"
            >
              {t("redeem.toAccount")}
            </Link>
          </div>
        )}
        {result.state === "error" && (
          <p className="mt-5 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            {t(result.key)}
          </p>
        )}
      </div>
    </div>
  );
}
