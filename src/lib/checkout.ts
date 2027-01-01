import { supabase } from "@/integrations/supabase/client";

/** Stash a pending Pro purchase across the login round-trip. */
export const BUY_KEY = "airlane.buy";

export async function postCheckout(): Promise<{ url?: string; error?: string }> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return { error: "unauthorized" };
  const res = await fetch("/api/public/checkout", {
    method: "POST",
    headers: { authorization: `Bearer ${data.session.access_token}` },
  });
  return (await res.json().catch(() => ({}))) as { url?: string; error?: string };
}

/**
 * Kick off the Pro purchase. Logged-in users go straight to Stripe;
 * anonymous users stash intent and bounce through /auth — the account
 * page resumes the checkout after sign-in.
 */
export async function startProCheckout(): Promise<{ url?: string; error?: string }> {
  const r = await postCheckout();
  if (r.error === "unauthorized") {
    localStorage.setItem(BUY_KEY, "1");
    window.location.href = "/auth";
    return {};
  }
  if (r.url) window.location.href = r.url;
  return r;
}
