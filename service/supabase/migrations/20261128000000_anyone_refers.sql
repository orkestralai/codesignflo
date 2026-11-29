-- Referrals, round two. Replaced in place; safe to run again (create or replace keeps the functions' grants).
-- - Anyone can refer designers, developers too: an account isn't a designer's or a developer's, so the referral
--   link (in Billing) and inviting someone to a project as a designer count whoever does it. The invited designer
--   still has to be new to CoDesignFlo and pay a seat. (As in 20261122000100_referrals, without the design-side check.)
-- - A code typed in Billing (redeem_referral: a person's code, or a campaign's such as PHLAUNCH): any account that
--   never paid, however old (a link binds only a brand-new one).
-- - At most 3 free months per referrer, ever (was 12 a rolling year). The service applies them only once the
--   referrer has paid a first invoice of their own (mcp/referrals.ts).

create or replace function public.bind_referral(p_referee uuid, p_referrer uuid, p_via text, p_project text default null,
                                                p_new_within interval default null) returns text
language plpgsql security definer set search_path = public as $$
declare
  ee text;
  re text;
  fig text;
  made timestamptz;
begin
  if p_referee is null or p_referrer is null then return 'not_eligible'; end if;
  if p_referee = p_referrer then return 'own'; end if;
  select lower(u.email), u.created_at, pr.figma_user_id into ee, made, fig
  from auth.users u left join profiles pr on pr.id = u.id where u.id = p_referee;
  select lower(email) into re from auth.users where id = p_referrer;
  if ee is null or re is null then return 'not_eligible'; end if;
  if ee = re then return 'own'; end if;
  if exists (select 1 from referrals where referee = p_referee or referee_email = ee) then return 'already'; end if;
  -- The demo's simulated developer and its kind never count.
  if ee like '%@demo.codesignflo.com' or re like '%@demo.codesignflo.com' then return 'not_eligible'; end if;
  -- Brand new: made just now (a link) and never paid, as this email, this Figma account or this account.
  if p_new_within is not null and made < now() - p_new_within then return 'not_new'; end if;
  if exists (select 1 from billing_history where email = ee or (fig is not null and figma_user_id = fig))
     or exists (select 1 from billing_accounts where user_id = p_referee and (stripe_customer_id is not null or stripe_subscription_id is not null))
     or exists (select 1 from designer_seats s join billing_accounts a on a.user_id = s.payer and a.stripe_subscription_id is not null where s.email = ee) then
    return 'not_new';
  end if;
  insert into referrals (referrer, referee, referee_email, via, project_id) values (p_referrer, p_referee, ee, p_via, p_project)
  on conflict do nothing;
  if not found then return 'already'; end if;
  return 'bound';
end;
$$;

create or replace function public.invite(p_project text, p_email text, p_role text default 'developer', p_email_them boolean default true) returns text
language plpgsql security definer set search_path = public as $$
declare
  existing uuid;
  current_role_ text;
  e text := lower(trim(p_email));
  result text := 'invited';
begin
  if not public.is_member(p_project) then raise exception 'you are not in this project'; end if;
  if public.is_demo(p_project) then raise exception 'the demo project is just for you and Alex — start a project of your own to invite people' using errcode = '42501'; end if;
  if p_role not in ('developer', 'designer', 'admin') then raise exception 'role must be developer, designer or admin'; end if;
  if p_role = 'admin' and not public.is_member(p_project, array['admin']) then raise exception 'only admins can invite admins'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'that is not an email address'; end if;
  select id into existing from auth.users where lower(email) = e;
  if existing is not null then
    select role into current_role_ from project_members where project_id = p_project and user_id = existing;
  end if;
  -- Already in the project: an admin changes their role; anyone else leaves it as it is.
  if current_role_ is not null then
    if current_role_ = p_role or not public.is_member(p_project, array['admin']) then return 'member'; end if;
    if current_role_ = 'admin' and exists (select 1 from projects where id = p_project and owner = existing) then
      raise exception 'the project''s owner stays an admin';
    end if;
    if current_role_ = 'admin' and (select count(*) from project_members where project_id = p_project and role = 'admin') = 1 then
      raise exception 'that''s the project''s last admin — make someone else an admin first';
    end if;
    update project_members set role = p_role where project_id = p_project and user_id = existing;
    update invitations set role = p_role where project_id = p_project and email = e;
    return 'role_changed';
  end if;
  insert into invitations (project_id, email, role, invited_by) values (p_project, e, p_role, auth.uid())
  on conflict (project_id, email) do update set role = excluded.role, invited_by = excluded.invited_by;
  if existing is not null then
    insert into project_members (project_id, user_id, role) values (p_project, existing, p_role) on conflict do nothing;
    update invitations set accepted_at = now() where project_id = p_project and email = e;
    result := 'added';
  elsif p_role = 'designer' then
    -- A referral: anyone in the project inviting a designer (developers too).
    if e <> lower((select email from auth.users where id = auth.uid()))
       and e not like '%@demo.codesignflo.com' then
      insert into referral_invites (email, referrer, project_id) values (e, auth.uid(), p_project) on conflict do nothing;
    end if;
  end if;
  -- Inviting the same person again within the email limit still records the invitation; only the email waits.
  if p_email_them and not exists (select 1 from invitations where project_id = p_project and email = e and last_sent_at > now() - interval '2 minutes') then
    perform public.queue_invitation_email(p_project, e);
  end if;
  return result;
end;
$$;


-- A code typed in Billing counts as 'code'.
alter table public.referrals drop constraint if exists referrals_via_check;
alter table public.referrals add constraint referrals_via_check check (via in ('invite', 'link', 'code'));

-- Atomic per referrer (3 ever, counted with a lock): 'banked' with the reward's id, 'capped', or 'done' when it was
-- handled before (a webhook retried); 'not_qualified' otherwise.
create or replace function public.referral_earn(p_referral bigint, p_cents int, p_currency text)
returns table (result text, reward_id bigint)
language plpgsql security definer set search_path = public as $$
declare
  r referrals;
  rid bigint;
begin
  select * into r from referrals where id = p_referral for update;
  if r.id is null or r.referrer is null then return query select 'not_qualified'::text, null::bigint; return; end if;
  if r.status in ('rewarded', 'capped') then
    return query select 'done'::text, (select w.id from referral_rewards w where w.referral_id = r.id); return;
  end if;
  if r.status <> 'qualified' or coalesce(p_cents, 0) <= 0 then return query select 'not_qualified'::text, null::bigint; return; end if;
  perform pg_advisory_xact_lock(hashtext('referral_rewards:' || r.referrer::text));
  if (select count(*) from referral_rewards where referrer = r.referrer and status <> 'void') >= 3 then
    update referrals set status = 'capped', updated_at = now() where id = r.id;
    return query select 'capped'::text, null::bigint; return;
  end if;
  insert into referral_rewards (referral_id, referrer, cents, currency, expires_at)
  values (r.id, r.referrer, p_cents, lower(p_currency), now() + interval '12 months') returning id into rid;
  update referrals set status = 'rewarded', updated_at = now() where id = r.id;
  return query select 'banked'::text, rid;
end;
$$;

-- Billing's "Have a code?": like a link's code, but for any account that never paid (not only a new one). What
-- happened, as a word: 'bound', 'already', 'own', 'not_new' (paid before), 'not_eligible' or 'invalid'.
create or replace function public.redeem_referral(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c text := upper(btrim(coalesce(p_code, '')));
  referrer uuid;
begin
  if uid is null then raise exception 'sign in first'; end if;
  if c !~ '^[A-HJ-NP-Z2-9]{8}$' then return 'invalid'; end if;
  if (select count(*) from rate_log where user_id = uid and what = 'referral' and at > now() - interval '1 hour') >= 10 then
    return 'invalid';
  end if;
  insert into rate_log (user_id, what) values (uid, 'referral');
  select user_id into referrer from referral_codes where code = c;
  if referrer is null then return 'invalid'; end if;
  return public.bind_referral(uid, referrer, 'code', null, null);
end;
$$;
revoke execute on function public.redeem_referral(text) from public, anon;
grant execute on function public.redeem_referral(text) to authenticated;
