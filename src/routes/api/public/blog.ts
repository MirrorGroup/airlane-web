import { createFileRoute } from "@tanstack/react-router";

const COLUMNS =
  "id, slug, title_zh, title_en, summary_zh, summary_en, body_zh, body_en, cover_url, tags, published, published_at";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      // Edge-cached: every visitor used to hit PostgREST directly —
      // now only the first request per TTL window reaches Supabase.
      "cache-control": "public, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}

/**
 * Public blog content, edge-cached at the Vercel CDN. Mirroring the
 * filters the client-side fetchers applied: live posts only
 * (published_at <= now). ?slug= returns a single post.
 */
export const Route = createFileRoute("/api/public/blog")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { supabaseAdmin } = await import(
          "@/integrations/supabase/client.server"
        );
        const slug = new URL(request.url).searchParams.get("slug");
        const now = new Date().toISOString();

        if (slug) {
          const { data, error } = await supabaseAdmin
            .from("blog_posts")
            .select(COLUMNS)
            .eq("slug", slug)
            .lte("published_at", now)
            .maybeSingle();
          if (error) return json({ error: "query_failed" }, 500);
          return json({ post: data ?? null });
        }

        const { data, error } = await supabaseAdmin
          .from("blog_posts")
          .select(COLUMNS)
          .lte("published_at", now)
          .order("published_at", { ascending: false });
        if (error) return json({ error: "query_failed" }, 500);
        return json(data ?? []);
      },
    },
  },
});
