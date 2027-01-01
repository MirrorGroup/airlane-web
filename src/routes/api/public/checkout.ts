import { createFileRoute } from "@tanstack/react-router";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

// Promo pricing — bump both numbers together when the campaign ends.
const PRO_PRICE_CENTS = 599;
const PRO_NAME = "AirLane Pro Lifetime Membership";

/**
 * POST /api/public/checkout — create a Stripe Checkout session for the
 * lifetime Pro SKU and return its hosted-page URL. Fulfillment happens
 * in this site's own /api/webhooks/stripe on checkout.session.completed
 * (metadata.action='buy_pro'): it writes plan_purchases + profiles.plan.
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

        const { Stripe } = await import("stripe");
        const stripe = new Stripe(secret);
        const session = await stripe.checkout.sessions.create({
          mode: "payment",
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: "usd",
                unit_amount: PRO_PRICE_CENTS,
                product_data: { name: PRO_NAME },
              },
            },
          ],
          metadata: { action: "buy_pro", user_id: data.user.id },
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
