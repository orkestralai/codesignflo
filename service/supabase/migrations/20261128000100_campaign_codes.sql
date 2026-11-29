-- Campaign codes: a referral code may also be a word such as PRODUCTHUNT (4 to 20 letters and digits, kept in
-- capitals; typed or linked in any case). People's own codes stay 8 random characters with no look-alikes. As in
-- 20261122000100_referrals and 20261128000000_anyone_refers, with the wider format. Safe to run again.

alter table public.referral_codes drop constraint if exists referral_codes_code_check;
alter table public.referral_codes add constraint referral_codes_code_check check (code ~ '^[A-Z0-9]{4,20}$');

create or replace function public.claim_referral(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c text := upper(btrim(coalesce(p_code, '')));
  referrer uuid;
begin
  if uid is null then raise exception 'sign in first'; end if;
  if c !~ '^[A-Z0-9]{4,20}$' then return 'invalid'; end if;
  if (select count(*) from rate_log where user_id = uid and what = 'referral' and at > now() - interval '1 hour') >= 10 then
    return 'invalid';
  end if;
  insert into rate_log (user_id, what) values (uid, 'referral');
  select user_id into referrer from referral_codes where code = c;
  if referrer is null then return 'invalid'; end if;
  return public.bind_referral(uid, referrer, 'link', null, interval '1 day');
end;
$$;

create or replace function public.redeem_referral(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c text := upper(btrim(coalesce(p_code, '')));
  referrer uuid;
begin
  if uid is null then raise exception 'sign in first'; end if;
  if c !~ '^[A-Z0-9]{4,20}$' then return 'invalid'; end if;
  if (select count(*) from rate_log where user_id = uid and what = 'referral' and at > now() - interval '1 hour') >= 10 then
    return 'invalid';
  end if;
  insert into rate_log (user_id, what) values (uid, 'referral');
  select user_id into referrer from referral_codes where code = c;
  if referrer is null then return 'invalid'; end if;
  return public.bind_referral(uid, referrer, 'code', null, null);
end;
$$;
