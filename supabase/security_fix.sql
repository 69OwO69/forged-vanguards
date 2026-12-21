-- Forged Vanguards: security fix. Run once, AFTER social.sql and social2.sql. Safe to run again.
-- Names (and the owner check) now come from the login itself, which is unique, not from the profile field a player can edit.
create or replace function public.fv_uname(p uuid) returns text
language sql stable security definer set search_path=public,auth as $$
  select coalesce((select upper(split_part(email,'@',1)) from auth.users
    where id=p and lower(email) like '%@players.forgedvanguards.game'),'PILOT') $$;
create or replace function public.fv_is_owner(p uuid) returns boolean
language sql stable security definer set search_path=public,auth as $$
  select exists(select 1 from auth.users where id=p and lower(email)='anju@players.forgedvanguards.game') $$;

-- internal helpers are not callable by players
revoke execute on function public.fv_save_guard(), public.fv_uname(uuid), public.fv_is_owner(uuid),
  public.fv_strip_escrow(uuid,jsonb), public.fv_market_expire(), public.fv_player_name() from public, anon, authenticated;
grant execute on function public.fv_is_owner(uuid) to authenticated;   -- the news rule needs it
