-- Gift / promo redemption codes for plan upgrades (e.g. Telegram group
-- lifetime memberships). Codes are managed via the service role only;
-- redemption goes through POST /api/public/redeem which calls
-- redeem_gift_code() — a single SECURITY DEFINER call so code lookup,
-- quota check, redemption record and plan upgrade stay atomic.

CREATE TABLE IF NOT EXISTS public.gift_codes (
  code        text PRIMARY KEY,             -- normalized uppercase, e.g. TG26-X8K2-P9QR-M4WN
  batch       text NOT NULL,                -- e.g. 'tg-2027-01' — revocable as a group
  max_uses    integer NOT NULL DEFAULT 1,   -- 1 = single-use; N = shared group code
  used_count  integer NOT NULL DEFAULT 0,
  plan        text NOT NULL DEFAULT 'pro',
  plan_until  timestamptz NOT NULL DEFAULT '2099-12-31',
  expires_at  timestamptz,                  -- deadline for redeeming the code itself
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  revoked_at  timestamptz
);

CREATE TABLE IF NOT EXISTS public.gift_redemptions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code        text NOT NULL REFERENCES public.gift_codes(code),
  identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
  redeemed_at timestamptz NOT NULL DEFAULT now()
);
-- One gift redemption per identity, ever.
CREATE UNIQUE INDEX IF NOT EXISTS gift_redemptions_identity_uidx
  ON public.gift_redemptions(identity_id);

ALTER TABLE public.gift_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_redemptions ENABLE ROW LEVEL SECURITY;
-- No public policies: service role only. Clients never read these tables
-- directly; results come back through the redeem endpoint.

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan_expires_at timestamptz;

CREATE OR REPLACE FUNCTION public.redeem_gift_code(p_code text, p_user uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_identity uuid;
  c public.gift_codes%ROWTYPE;
BEGIN
  -- Registered accounts only: anonymous identities have no auth_user_id
  -- and therefore can't reach this branch.
  SELECT id INTO v_identity FROM public.identities WHERE auth_user_id = p_user;
  IF v_identity IS NULL THEN
    RETURN jsonb_build_object('status', 'no_identity');
  END IF;

  IF EXISTS (SELECT 1 FROM public.gift_redemptions WHERE identity_id = v_identity) THEN
    RETURN jsonb_build_object('status', 'already');
  END IF;

  SELECT * INTO c FROM public.gift_codes
   WHERE code = upper(btrim(p_code))
   FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'invalid'); END IF;
  IF c.revoked_at IS NOT NULL THEN RETURN jsonb_build_object('status', 'revoked'); END IF;
  IF c.expires_at IS NOT NULL AND c.expires_at < now() THEN RETURN jsonb_build_object('status', 'expired'); END IF;
  IF c.used_count >= c.max_uses THEN RETURN jsonb_build_object('status', 'exhausted'); END IF;

  INSERT INTO public.gift_redemptions(code, identity_id) VALUES (c.code, v_identity);
  UPDATE public.gift_codes SET used_count = used_count + 1 WHERE code = c.code;
  UPDATE public.profiles
     SET plan = c.plan, plan_expires_at = c.plan_until
   WHERE id = p_user;

  RETURN jsonb_build_object('status', 'ok', 'plan', c.plan, 'until', c.plan_until);
END;
$$;
