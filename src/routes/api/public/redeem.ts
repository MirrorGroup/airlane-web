import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const bodySchema = z.object({
  code: z.string().min(4).max(64),
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/**
 * POST /api/public/redeem — apply a gift/promo code to a registered
 * account (Bearer JWT required; anonymous identities are rejected by
 * redeem_gift_code as "no_identity"). The whole check-and-upgrade runs
 * inside one Postgres function so concurrent redemptions of a shared
 * code can't oversell max_uses.
 */
export const Route = createFileRoute("/api/public/redeem")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = bodySchema.parse(await request.json());
        } catch {
          return json({ error: "invalid_request" }, 400);
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
          return json({ error: "unauthorized" }, 401);
        }
        const { data, error } = await supabaseAdmin.auth.getUser(
          authHeader.slice(7).trim(),
        );
        if (error || !data.user) return json({ error: "unauthorized" }, 401);

        const { data: rawResult, error: rpcError } = await supabaseAdmin.rpc(
          "redeem_gift_code",
          { p_code: parsed.code, p_user: data.user.id },
        );
        if (rpcError) return json({ error: "redeem_failed" }, 500);
        const result = rawResult as {
          status?: string;
          plan?: string;
          until?: string;
        } | null;

        switch (result?.status) {
          case "ok":
            return json({ ok: true, plan: result.plan, until: result.until });
          case "already":
            return json({ error: "already_redeemed" }, 409);
          case "invalid":
            return json({ error: "invalid_code" }, 404);
          case "revoked":
            return json({ error: "code_revoked" }, 410);
          case "expired":
            return json({ error: "code_expired" }, 410);
          case "exhausted":
            return json({ error: "code_exhausted" }, 409);
          case "no_identity":
            return json({ error: "account_required" }, 403);
          default:
            return json({ error: "redeem_failed" }, 500);
        }
      },
    },
  },
});
