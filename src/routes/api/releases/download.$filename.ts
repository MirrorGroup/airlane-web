import { createFileRoute } from "@tanstack/react-router";
import { ghProxyUrl, r2Url, resolveAssetUrl } from "@/lib/releases";

/**
 * Download mirror: redirects to the best reachable host instead of
 * streaming bytes through Vercel — streaming ~200 installers burned the
 * whole 10 GB Hobby origin-transfer quota. Preference order:
 *   R2 (when the asset has been synced to the bucket)
 *   → GHProxy for mainland-China visitors → GitHub for everyone else.
 * Only filenames published in a current release are resolved.
 */
export const Route = createFileRoute("/api/releases/download/$filename")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const asset = await resolveAssetUrl(params.filename);
        if (!asset) {
          return new Response(JSON.stringify({ error: "asset_not_found" }), {
            status: 404,
            headers: { "content-type": "application/json" },
          });
        }

        const redirect = (url: string) =>
          new Response(null, {
            status: 302,
            // no-store: the best target varies by visitor country and by
            // whether the asset has reached R2 yet — never cache the hop.
            headers: { location: url, "cache-control": "no-store" },
          });

        const r2 = r2Url(params.filename);
        if (r2) {
          try {
            const probe = await fetch(r2, {
              method: "HEAD",
              signal: AbortSignal.timeout(3000),
            });
            if (probe.ok) return redirect(r2);
          } catch {
            // Bucket unreachable or object missing — fall through to geo.
          }
        }

        const country = request.headers.get("x-vercel-ip-country") ?? "";
        return redirect(
          country === "CN" ? ghProxyUrl(asset.url) : asset.url,
        );
      },
    },
  },
});
