import { createFileRoute } from "@tanstack/react-router";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/**
 * POST /api/public/checkout — create a Stripe Checkout session for the
 * AirLane Pro membership SKU (the kind='membership' row in
 * poolvip_products) and return its hosted-page URL. Fulfillment happens
 * in the PoolVIP webhook on checkout.session.completed: it records the
 * order/payment and writes profiles.plan/plan_expires_at.
 */
export const Route = createFileRoute("/api/public/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["STRIPE_SECRET_KEY"];
        if (!secret) return json({ error: "checkout_not_configured" }, 503);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
          return json({ error: "unauthorized" }, 401);
        }
        const { data, error } = await supabaseAdmin.auth.getUser(
          authHeader.slice(7).trim(),
        );
        if (error || !data.user) return json({ error: "unauthorized" }, 401);

        const { resolveIdentityByUserId } = await import("@/lib/identity.functions");
        const identity = await resolveIdentityByUserId(data.user.id);
        if (!identity) return json({ error: "account_required" }, 403);

        const { data: product } = await supabaseAdmin
          .from("poolvip_products")
          .select("id, title, period, direct_price")
          .eq("kind", "membership")
          .eq("published", true)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!product) return json({ error: "product_unavailable" }, 503);

        // Already lifetime pro? No point taking another payment.
        const { data: prof } = await supabaseAdmin
          .from("profiles")
          .select("plan, plan_expires_at")
          .eq("id", data.user.id)
          .maybeSingle();
        if (
          prof?.plan === "pro" &&
          prof.plan_expires_at &&
          new Date(prof.plan_expires_at).getFullYear() >= 2099
        ) {
          return json({ error: "already_lifetime" }, 409);
        }

        const origin =
          request.headers.get("origin") ??
          `https://${request.headers.get("host") ?? "www.airlane.cloud"}`;
        const title = (product.title as { zh?: string; en?: string }) ?? {};

        const { Stripe } = await import("stripe");
        const stripe = new Stripe(secret);
        const session = await stripe.checkout.sessions.create({
          mode: "payment",
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: "usd",
                unit_amount: Math.round(Number(product.direct_price) * 100),
                product_data: {
                  name: title.en || title.zh || "AirLane Pro Membership",
                },
              },
            },
          ],
          // The PoolVIP webhook keys fulfillment off this metadata —
          // action/product_id/identity_id must match its contract.
          metadata: {
            action: "buy",
            product_id: product.id,
            identity_id: identity.id,
          },
          customer_email: data.user.email ?? undefined,
          success_url: `${origin}/account?pro=1`,
          cancel_url: `${origin}/account`,
        });
        if (!session.url) return json({ error: "checkout_failed" }, 500);
        return json({ url: session.url });
      },
    },
  },
});
