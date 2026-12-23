-- CoDesignFlo is only run on a team's own server: nobody pays, nothing is counted. Every person's state is 'active',
-- whatever the database's mode (a server's already was, by its mode 'selfhost'; a development database counted
-- free sends). The billing tables and functions of earlier migrations stay: plugins up to 0.5.10 ask for this state.
create or replace function public.billing_state(p_owner uuid) returns text
language sql stable security definer set search_path = public as $$ select 'active'::text $$;
