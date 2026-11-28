CREATE OR REPLACE FUNCTION public.gemston_qualify_referral()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE v_inviter bigint;
BEGIN
 SELECT referrer_id INTO v_inviter FROM public.gemston_players WHERE telegram_id = NEW.telegram_id;
 IF v_inviter IS NOT NULL THEN
  INSERT INTO public.gemston_referral_rewards(invitee_id,inviter_id,withdrawal_id,reward_usd)
  VALUES(NEW.telegram_id,v_inviter,NEW.id,7) ON CONFLICT(invitee_id) DO NOTHING;
 END IF;
 RETURN NEW;
END $function$;