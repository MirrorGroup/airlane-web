import { createFileRoute } from "@tanstack/react-router";

const PAGE_COLUMNS =
  "id, section_id, slug, title_zh, title_en, summary_zh, summary_en, body_zh, body_en, position, published, updated_at";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "public, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}

/**
 * Public docs content, edge-cached at the Vercel CDN (same reasoning as
 * /api/public/blog). Returns {sections, pages} for the index, or
 * ?slug= for a single page {page}.
 */
export const Route = createFileRoute("/api/public/docs")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { supabaseAdmin } = await import(
          "@/integrations/supabase/client.server"
        );
        const slug = new URL(request.url).searchParams.get("slug");

        if (slug) {
          const { data, error } = await supabaseAdmin
            .from("doc_pages")
            .select(PAGE_COLUMNS)
            .eq("slug", slug)
            .maybeSingle();
          if (error) return json({ error: "query_failed" }, 500);
          return json({ page: data ?? null });
        }

        const [sections, pages] = await Promise.all([
          supabaseAdmin
            .from("doc_sections")
            .select("id, slug, title_zh, title_en, position")
            .order("position", { ascending: true }),
          supabaseAdmin
            .from("doc_pages")
            .select(PAGE_COLUMNS)
            .order("position", { ascending: true }),
        ]);
        if (sections.error || pages.error)
          return json({ error: "query_failed" }, 500);
        return json({ sections: sections.data ?? [], pages: pages.data ?? [] });
      },
    },
  },
});
