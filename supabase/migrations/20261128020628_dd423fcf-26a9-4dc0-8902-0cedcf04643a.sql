-- 1. stone_players
CREATE TABLE public.stone_players (
  telegram_id bigint PRIMARY KEY,
  first_name text NOT NULL DEFAULT '',
  referrer_id bigint REFERENCES public.stone_players(telegram_id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT ALL ON public.stone_players TO service_role;

ALTER TABLE public.stone_players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stone_players_service"
  ON public.stone_players
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE INDEX stone_players_referrer ON public.stone_players USING btree (referrer_id);

-- 2. stone_verified_withdrawals
CREATE TABLE public.stone_verified_withdrawals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES public.stone_players(telegram_id) ON DELETE CASCADE,
  transaction_hash text NOT NULL UNIQUE,
  currency text NOT NULL,
  amount numeric NOT NULL,
  destination text NOT NULL,
  verified_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT ALL ON public.stone_verified_withdrawals TO service_role;

ALTER TABLE public.stone_verified_withdrawals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stone_withdrawals_read_service"
  ON public.stone_verified_withdrawals
  FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "stone_withdrawals_insert_service"
  ON public.stone_verified_withdrawals
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE INDEX stone_withdrawals_player ON public.stone_verified_withdrawals USING btree (telegram_id);

-- 3. stone_referral_rewards
CREATE TABLE public.stone_referral_rewards (
  invitee_id bigint PRIMARY KEY REFERENCES public.stone_players(telegram_id) ON DELETE CASCADE,
  inviter_id bigint NOT NULL REFERENCES public.stone_players(telegram_id) ON DELETE CASCADE,
  withdrawal_id uuid NOT NULL UNIQUE REFERENCES public.stone_verified_withdrawals(id) ON DELETE CASCADE,
  reward_usd numeric NOT NULL DEFAULT 7,
  stone_amount numeric,
  coin_price_usd numeric,
  credited_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT ALL ON public.stone_referral_rewards TO service_role;

ALTER TABLE public.stone_referral_rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stone_rewards_service"
  ON public.stone_referral_rewards
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE INDEX stone_rewards_inviter ON public.stone_referral_rewards USING btree (inviter_id);

-- 4. Functions & triggers
CREATE OR REPLACE FUNCTION public.stone_touch()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.stone_lock_referrer()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.referrer_id IS DISTINCT FROM OLD.referrer_id THEN
    RAISE EXCEPTION 'Referrer cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.stone_qualify_referral()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_inviter bigint;
BEGIN
  SELECT referrer_id INTO v_inviter
  FROM public.stone_players
  WHERE telegram_id = NEW.telegram_id;

  IF v_inviter IS NOT NULL THEN
    INSERT INTO public.stone_referral_rewards (invitee_id, inviter_id, withdrawal_id, reward_usd)
    VALUES (NEW.telegram_id, v_inviter, NEW.id, 7)
    ON CONFLICT (invitee_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER stone_players_touch
  BEFORE UPDATE ON public.stone_players
  FOR EACH ROW EXECUTE FUNCTION public.stone_touch();

CREATE TRIGGER stone_players_lock_referrer
  BEFORE UPDATE ON public.stone_players
  FOR EACH ROW EXECUTE FUNCTION public.stone_lock_referrer();

CREATE TRIGGER stone_withdrawals_touch
  BEFORE UPDATE ON public.stone_verified_withdrawals
  FOR EACH ROW EXECUTE FUNCTION public.stone_touch();

CREATE TRIGGER stone_withdrawals_qualify_referral
  AFTER INSERT ON public.stone_verified_withdrawals
  FOR EACH ROW EXECUTE FUNCTION public.stone_qualify_referral();

CREATE TRIGGER stone_rewards_touch
  BEFORE UPDATE ON public.stone_referral_rewards
  FOR EACH ROW EXECUTE FUNCTION public.stone_touch();

-- 5. RPCs
CREATE OR REPLACE FUNCTION public.stone_register(
  p_id bigint,
  p_first text,
  p_referrer bigint DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_ref bigint;
BEGIN
  IF p_id <= 0 OR p_id > 9007199254740991 THEN
    RAISE EXCEPTION 'Invalid Telegram identity';
  END IF;

  IF p_referrer IS NOT NULL AND p_referrer <> p_id THEN
    SELECT telegram_id INTO v_ref
    FROM public.stone_players
    WHERE telegram_id = p_referrer;
  END IF;

  INSERT INTO public.stone_players (telegram_id, first_name, referrer_id)
  VALUES (p_id, left(coalesce(p_first, ''), 256), v_ref)
  ON CONFLICT (telegram_id) DO UPDATE SET first_name = EXCLUDED.first_name;
END;
$$;

CREATE OR REPLACE FUNCTION public.stone_referral_summary(
  p_id bigint,
  p_coin_price numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_result jsonb;
BEGIN
  IF p_coin_price IS NOT NULL AND p_coin_price > 0 THEN
    UPDATE public.stone_referral_rewards
    SET stone_amount = trunc(reward_usd / p_coin_price, 4),
        coin_price_usd = p_coin_price,
        credited_at = now()
    WHERE inviter_id = p_id AND credited_at IS NULL;
  END IF;

  SELECT jsonb_build_object(
    'userId', p_id,
    'total', (SELECT count(*) FROM public.stone_players WHERE referrer_id = p_id),
    'qualified', (SELECT count(*) FROM public.stone_referral_rewards WHERE inviter_id = p_id),
    'pending', (
      SELECT count(*)
      FROM public.stone_players p
      WHERE p.referrer_id = p_id
        AND NOT EXISTS (
          SELECT 1 FROM public.stone_referral_rewards r WHERE r.invitee_id = p.telegram_id
        )
    ),
    'earnedCoins', coalesce((SELECT sum(stone_amount) FROM public.stone_referral_rewards WHERE inviter_id = p_id), 0),
    'awaitingPriceUsd', coalesce((SELECT sum(reward_usd) FROM public.stone_referral_rewards WHERE inviter_id = p_id AND credited_at IS NULL), 0),
    'friends', coalesce((
      SELECT jsonb_agg(f)
      FROM (
        SELECT
          p.first_name AS name,
          p.created_at AS "joinedAt",
          EXISTS (
            SELECT 1 FROM public.stone_referral_rewards r WHERE r.invitee_id = p.telegram_id
          ) AS qualified
        FROM public.stone_players p
        WHERE p.referrer_id = p_id
        ORDER BY p.created_at DESC
        LIMIT 50
      ) f
    ), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.stone_register(bigint, text, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.stone_register(bigint, text, bigint) TO service_role;

REVOKE ALL ON FUNCTION public.stone_referral_summary(bigint, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.stone_referral_summary(bigint, numeric) TO service_role;