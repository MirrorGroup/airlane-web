-- ============================================================
-- plan_purchases: AirLane Pro paid-membership ledger. Written by
-- /api/webhooks/stripe on checkout.session.completed; refund status
-- maintained on charge.refunded. Service-role only — RLS deny-all,
-- every access goes through the Stripe webhook / admin key.
-- Idempotent.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.plan_purchases (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stripe_session_id     text NOT NULL UNIQUE,
  stripe_payment_intent text,
  amount_cents          integer NOT NULL,
  currency              text NOT NULL DEFAULT 'usd',
  period                text NOT NULL DEFAULT 'lifetime',
  plan_expires_at       timestamptz,
  refunded_at           timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plan_purchases_user_idx ON public.plan_purchases(user_id);
CREATE INDEX IF NOT EXISTS plan_purchases_pi_idx ON public.plan_purchases(stripe_payment_intent);

ALTER TABLE public.plan_purchases ENABLE ROW LEVEL SECURITY;
