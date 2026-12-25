import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const bodySchema = z.object({
  confirm: z.literal("delete"),
  // Shipped clients send an explicit null for registered accounts.
  guest_token: z.string().min(10).max(200).nullish(),
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

type IdentityRef = { id: string; kind: string; authUserId: string | null };

/**
 * Resolve the caller to an identity, either via Bearer JWT (registered
 * account) or via the anonymous access token in the request body.
 */
async function resolveCaller(
  request: Request,
  guestToken: string | null | undefined,
): Promise<IdentityRef | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const authHeader = request.headers.get("authorization");

  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) return null;
    const { data: identity, error: identityError } = await supabaseAdmin
      .from("identities")
      .select("id, kind, auth_user_id")
      .eq("auth_user_id", data.user.id)
      .maybeSingle();
    // A failed lookup must not pass for "no identity": that would skip the
    // subscription check. The handler turns this into delete_failed.
    if (identityError) throw identityError;
    // Deletion must work even when the signup trigger never created an
    // identity row — the auth user is still deletable.
    return {
      id: identity?.id ?? null,
      kind: identity?.kind ?? "registered",
      authUserId: data.user.id,
    } as IdentityRef;
  }

  if (!guestToken) return null;
  const { resolveAnonymousByToken } = await import("@/lib/identity.functions");
  const identity = await resolveAnonymousByToken(guestToken);
  if (!identity) return null;
  return { id: identity.id, kind: identity.kind, authUserId: identity.auth_user_id };
}

/** True when the identity still has an auto-renewing PoolVIP order. */
async function hasActiveSubscription(identityId: string | null) {
  if (!identityId) return false;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("poolvip_orders")
    .select("id")
    .eq("identity_id", identityId)
    .in("status", ["active", "provisioning"])
    .eq("auto_renew", true)
    .limit(1);
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

/**
 * POST /api/public/account/delete — permanent account deletion used by the
 * client app. Registered accounts authenticate via Bearer JWT; anonymous
 * identities via the guest_token body field. Deleting the identities row
 * cascades credentials, devices, cloud backups, favorites, pairing codes,
 * Mesh data and PoolVIP orders/payments (all ON DELETE CASCADE).
 */
export const Route = createFileRoute("/api/public/account/delete")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = bodySchema.parse(await request.json());
        } catch {
          return json({ error: "invalid_request" }, 400);
        }

        try {
          const caller = await resolveCaller(request, parsed.guest_token);
          if (!caller) return json({ error: "unauthorized" }, 401);

          if (await hasActiveSubscription(caller.id)) {
            return json({ error: "active_subscription" }, 409);
          }

          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          if (caller.id) {
            const { error } = await supabaseAdmin.from("identities").delete().eq("id", caller.id);
            if (error) return json({ error: "delete_failed" }, 500);
          }

          // Delete the auth user last: identities.auth_user_id is SET NULL,
          // so removing the auth row first would orphan the identity.
          if (caller.authUserId) {
            const { error } = await supabaseAdmin.auth.admin.deleteUser(caller.authUserId);
            if (error) return json({ error: "delete_failed" }, 500);
          }

          return json({ ok: true });
        } catch {
          return json({ error: "delete_failed" }, 500);
        }
      },
    },
  },
});
