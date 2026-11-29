-- Where new accounts came from. With the visitor's consent, the website remembers the first campaign tag
-- (utm_source, or a ?ref link's word) or referring site of a visit, and records it once the visitor creates an
-- account: Admin shows sign-ups by source. Only for a brand-new account (made within a day), once per account.

create table if not exists public.signup_sources (
  user_id uuid primary key references auth.users (id) on delete cascade,
  source text not null check (source ~ '^[a-z0-9][a-z0-9._-]{0,59}$'),
  campaign text check (campaign is null or campaign ~ '^[a-z0-9][a-z0-9._-]{0,59}$'),
  created_at timestamptz not null default now()
);
alter table public.signup_sources enable row level security;
-- No policies: read and written only through the functions below.

-- Returns 'recorded', 'already', 'not_new' or 'invalid'.
create or replace function public.record_signup_source(p_source text, p_campaign text default null) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  made timestamptz;
  src text := lower(trim(coalesce(p_source, '')));
  camp text := nullif(lower(trim(coalesce(p_campaign, ''))), '');
begin
  if uid is null then raise exception 'sign in first'; end if;
  if src !~ '^[a-z0-9][a-z0-9._-]{0,59}$' or (camp is not null and camp !~ '^[a-z0-9][a-z0-9._-]{0,59}$') then
    return 'invalid';
  end if;
  if exists (select 1 from signup_sources where user_id = uid) then return 'already'; end if;
  select created_at into made from auth.users where id = uid;
  if made is null or made < now() - interval '1 day' then return 'not_new'; end if;
  insert into signup_sources (user_id, source, campaign) values (uid, src, camp) on conflict do nothing;
  return 'recorded';
end;
$$;
revoke all on function public.record_signup_source(text, text) from public, anon;
grant execute on function public.record_signup_source(text, text) to authenticated;

-- Admin: sign-ups by source in the last p_days days, with how many of them are in a project (accounts
-- without a recorded source counted as "(unknown)").
create or replace function public.admin_signup_sources(p_days int default 30)
returns table (source text, campaign text, accounts bigint, in_project bigint, last_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.admin_caller() then raise exception 'admins only'; end if;
  return query
    select coalesce(s.source, '(unknown)'), s.campaign, count(*), count(*) filter (where exists (select 1 from project_members m where m.user_id = u.id)), max(u.created_at)
    from auth.users u left join signup_sources s on s.user_id = u.id
    where u.created_at >= now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 3650)))
    group by 1, 2
    order by 3 desc, 1;
end;
$$;
revoke all on function public.admin_signup_sources(int) from public, anon;
grant execute on function public.admin_signup_sources(int) to authenticated, service_role;
