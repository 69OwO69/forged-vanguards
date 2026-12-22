-- Forged Vanguards part 6: real replays on player profiles. Run AFTER online2.sql. Safe to run again.
create table if not exists public.replays(id uuid primary key default gen_random_uuid(), uid uuid not null, ts timestamptz not null default now(), won boolean not null, opp text, rec jsonb not null);
create index if not exists replays_u on public.replays(uid, ts desc);
alter table public.replays enable row level security;
revoke all on public.replays from anon, authenticated;

-- a battle against a saved mech is stored by the player who fought it (the newest 5, for 3 days)
create or replace function public.replay_add(p_rec jsonb, p_won boolean, p_opp text) returns uuid language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); nid uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  if exists(select 1 from sanctions where uid=me and ban_until>now()) then raise exception 'You are banned'; end if;
  if length(p_rec::text)>400000 then raise exception 'Replay too big'; end if;
  if exists(select 1 from replays where uid=me and ts>now()-interval '10 seconds') then raise exception 'Slow down'; end if;
  insert into replays(uid,won,opp,rec) values(me,coalesce(p_won,false),fv_clean(left(regexp_replace(coalesce(p_opp,'PILOT'),'[^A-Za-z0-9_ ]','','g'),20)),p_rec) returning id into nid;
  delete from replays where (uid=me and id not in (select id from replays where uid=me order by ts desc limit 5)) or ts<now()-interval '3 days';
  return nid;
end $$;

-- the last battles of a player: live matches come straight from the match itself
create or replace function public.replay_list(p_uid uuid) returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x order by x.ts desc),'[]') from (
    select * from (
      select 'r' k, id, ts, won, opp from replays where uid=p_uid and ts>now()-interval '3 days'
      union all
      select 'l', m.id, m.created_at, fv_team(m,p_uid)=m.winner and not fv_left(m.id,p_uid),
        case when fv_team(m,p_uid)='A' then m.b_name||coalesce(' + '||m.b2_name,'') else m.a_name||coalesce(' + '||m.a2_name,'') end
      from arena_matches m where p_uid in (m.a,m.b,m.a2,m.b2) and m.winner in ('A','B') and m.created_at>now()-interval '2 days'
        and exists(select 1 from arena_moves v where v.match_id=m.id and v.payload ? 'tc')
    ) u order by ts desc limit 10) x where auth.uid() is not null $$;

create or replace function public.replay_get(p_k text, p_id uuid) returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_k='r' then return (select jsonb_build_object('rec',rec) from replays where id=p_id); end if;
  -- only finished matches: nobody can look into a battle that is still going on
  return (select jsonb_build_object('m',to_jsonb(m),'ev',(select coalesce(jsonb_agg(jsonb_build_object('s',v.sender,'p',v.payload) order by v.id),'[]') from arena_moves v where v.match_id=m.id))
    from arena_matches m where m.id=p_id and m.winner is not null);
end $$;
do $$ declare f text; begin foreach f in array array['replay_add(jsonb,boolean,text)','replay_list(uuid)','replay_get(text,uuid)'] loop
  execute 'revoke execute on function public.'||f||' from public, anon'; execute 'grant execute on function public.'||f||' to authenticated'; end loop; end $$;
