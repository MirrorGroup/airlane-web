// Fetch helper for the edge-cached public content APIs (/api/public/*).
// Every browser pageview used to hit PostgREST directly; routing reads
// through the cached endpoints keeps Supabase egress near zero.
// SSR self-fetch must go through the public production origin: VERCEL_URL is
// a deployment-scoped domain that Deployment Protection can 401, which broke
// every $slug loader with 500s.
const ORIGIN =
  typeof window === "undefined"
    ? (process.env["SITE_URL"] ?? "https://www.airlane.cloud")
    : "";

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${ORIGIN}${path}`);
  if (!res.ok) throw new Error(`content api ${res.status}`);
  return (await res.json()) as T;
}
