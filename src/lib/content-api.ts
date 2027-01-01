// Fetch helper for the edge-cached public content APIs (/api/public/*).
// Every browser pageview used to hit PostgREST directly; routing reads
// through the cached endpoints keeps Supabase egress near zero.
const ORIGIN =
  typeof window === "undefined"
    ? (process.env["SITE_URL"] ??
      (process.env["VERCEL_URL"]
        ? `https://${process.env["VERCEL_URL"]}`
        : "https://www.airlane.cloud"))
    : "";

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${ORIGIN}${path}`);
  if (!res.ok) throw new Error(`content api ${res.status}`);
  return (await res.json()) as T;
}
