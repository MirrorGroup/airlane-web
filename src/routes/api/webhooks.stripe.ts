import { createFileRoute } from "@tanstack/react-router";

const LIFETIME_EXPIRES = "2099-12-31T23:59:59Z";

/**
 * POST /api/webhooks/stripe — AirLane's own Stripe event receiver,
 * independent of the PoolVIP site. Register in the Stripe dashboard
 * with events: checkout.session.completed, charge.refunded.
 *
 * checkout.session.completed (metadata.action='buy_pro') is the single
 * place paid Pro gets granted; charge.refunded revokes it unless the
 * account also holds a gift-code redemption.
 */
export const Route = createFileRoute("/api/webhooks/stripe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["STRIPE_WEBHOOK_SECRET"];
        const key = process.env["STRIPE_SECRET_KEY"];
        if (!secret || !key) return new Response("webhook_not_configured", { status: 500 });

        const { Stripe } = await import("stripe");
        const stripe = new Stripe(key);
        const body = await request.text();
        const sig = request.headers.get("stripe-signature") ?? "";
        let event;
        try {
          event = await stripe.webhooks.constructEventAsync(body, sig, secret);
        } catch {
          return new Response("invalid_signature", { status: 400 });
        }

        const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");

        if (event.type === "checkout.session.completed") {
          const session = event.data.object;
          const meta = session.metadata ?? {};
          const userId = meta["user_id"];
          if (meta["action"] === "buy_pro" && userId) {
            // Idempotent: Stripe retries webhooks — unique session_id
            // makes a second delivery a no-op.
            await db.from("plan_purchases").upsert(
              {
                user_id: userId,
                stripe_session_id: session.id,
                stripe_payment_intent:
                  typeof session.payment_intent === "string" ? session.payment_intent : null,
                amount_cents: session.amount_total ?? 0,
                plan_expires_at: LIFETIME_EXPIRES,
              },
              { onConflict: "stripe_session_id", ignoreDuplicates: true },
            );
            await db
              .from("profiles")
              .update({ plan: "pro", plan_expires_at: LIFETIME_EXPIRES })
              .eq("id", userId);
          }
        }

        if (event.type === "charge.refunded") {
          const pi = event.data.object.payment_intent;
          if (typeof pi === "string") {
            const { data: purchase } = await db
              .from("plan_purchases")
              .select("id, user_id")
              .eq("stripe_payment_intent", pi)
              .maybeSingle();
            if (purchase) {
              await db
                .from("plan_purchases")
                .update({ refunded_at: new Date().toISOString() })
                .eq("id", purchase.id);
              // Keep pro if a gift-code redemption also covers this
              // account — the refund only cancels the paid grant.
              const { data: identity } = await db
                .from("identities")
                .select("id")
                .eq("auth_user_id", purchase.user_id)
                .maybeSingle();
              const { data: gift } = identity
                ? await db
                    .from("gift_redemptions")
                    .select("id")
                    .eq("identity_id", identity.id)
                    .maybeSingle()
                : { data: null };
              if (!gift) {
                await db
                  .from("profiles")
                  .update({ plan: "free", plan_expires_at: null })
                  .eq("id", purchase.user_id);
              }
            }
          }
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});
