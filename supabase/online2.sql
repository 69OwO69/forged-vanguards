-- Forged Vanguards part 5: server-checked ranks, chat moderation, one combined check-in, save backups, live 2V2.
-- Run AFTER market2.sql. Safe to run again.

-- 1. MUTES AND BANS (only the owner account can use them) ------------------------------------------
create table if not exists public.sanctions(uid uuid primary key, mute_until timestamptz, ban_until timestamptz, reload_at timestamptz, updated_at timestamptz default now());
create table if not exists public.reports(id bigserial primary key, by_uid uuid not null, uid uuid not null, by_name text, name text, msgs jsonb, created_at timestamptz default now());
create index if not exists reports_who on public.reports(by_uid, uid, created_at);
alter table public.sanctions enable row level security;
alter table public.reports enable row level security;
revoke all on public.sanctions, public.reports from anon, authenticated;

create or replace function public.fv_ban_guard() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if exists(select 1 from sanctions where uid=auth.uid() and ban_until>now()) then raise exception 'You are banned'; end if;
  -- the owner restored an older save: the open game must load it before it may save again
  if tg_table_name='saves' and exists(select 1 from sanctions where uid=auth.uid() and reload_at is not null) then raise exception 'Save was restored, reload the game'; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['saves','chat_msgs','market_listings','market_bids','invites','friends','clans','clan_members','arena_queue','arena_moves','arena_players'] loop
    if to_regclass('public.'||t) is not null then
      execute format('drop trigger if exists fv_a_ban on public.%I', t);
      execute format('create trigger fv_a_ban before insert or update on public.%I for each row execute function public.fv_ban_guard()', t);
    end if;
  end loop;
end $$;

create or replace function public.mod_act(p_uid uuid, p_act text, p_min int) returns text language plpgsql security definer set search_path=public as $$
declare u timestamptz := now()+make_interval(mins => least(greatest(coalesce(p_min,10),1),5256000));
begin
  if not fv_is_owner(auth.uid()) then raise exception 'Owner only'; end if;
  if fv_is_owner(p_uid) then raise exception 'You cannot do that to yourself'; end if;
  insert into sanctions(uid) values(p_uid) on conflict do nothing;
  if p_act='mute' then update sanctions set mute_until=u, updated_at=now() where uid=p_uid;
  elsif p_act='ban' then
    update sanctions set ban_until=u, updated_at=now() where uid=p_uid;
    delete from chat_msgs where uid=p_uid and ch='g' and ts>now()-interval '1 day';
    delete from arena_queue where user_id=p_uid;
  elsif p_act='clear' then update sanctions set mute_until=null, ban_until=null, updated_at=now() where uid=p_uid;
  else raise exception 'Unknown action'; end if;
  return p_act;
end $$;

create or replace function public.report_player(p_uid uuid) returns text language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); m jsonb;
begin
  if me is null or p_uid=me or not exists(select 1 from auth.users where id=p_uid) then raise exception 'Player not found'; end if;
  if exists(select 1 from reports where by_uid=me and uid=p_uid and created_at>now()-interval '12 hours') then raise exception 'Already reported'; end if;
  if (select count(*) from reports where by_uid=me and created_at>now()-interval '1 day')>=10 then raise exception 'Too many reports today'; end if;
  -- their last messages that the reporter can see are attached as evidence
  select coalesce(jsonb_agg(body),'[]') into m from (select body from chat_msgs where uid=p_uid and ts>now()-interval '2 days'
    and (ch='g' or ch='c:'||coalesce(fv_my_clan()::text,'-') or (ch like 'd:%' and position(me::text in ch)>0)) order by id desc limit 6) x;
  insert into reports(by_uid,uid,by_name,name,msgs) values(me,p_uid,fv_uname(me),fv_uname(p_uid),m);
  return 'ok';
end $$;

-- 2. SWEAR FILTER -----------------------------------------------------------------------------------
create table if not exists public.bad_words(word text primary key, whole boolean not null default false);
alter table public.bad_words enable row level security;
revoke all on public.bad_words from anon, authenticated;
insert into public.bad_words(word,whole) values
 ('fuck',false),('fuk',true),('fck',true),('shit',false),('cunt',false),('bitch',false),('biatch',true),('nigger',false),('nigga',false),('faggot',false),('fag',true),('fags',true),
 ('whore',false),('slut',false),('asshole',false),('arsehole',false),('ass',true),('arse',true),('dumbass',true),('jackass',true),('bastard',false),('dickhead',false),('dick',true),('dicks',true),
 ('cock',true),('cocks',true),('cocksucker',false),('pussy',false),('wank',false),('twat',true),('prick',true),('tits',true),('titties',true),('penis',true),('vagina',true),('jizz',false),
 ('cum',true),('cumming',true),('blowjob',false),('handjob',false),('porn',false),('rape',true),('rapist',true),('retard',true),('retards',true),('retarded',true),('spic',true),('kike',true),
 ('chink',true),('coon',true),('gook',true),('wetback',true),('tranny',true),('paki',true),('dyke',true),('kys',true),('kill yourself',true),('piss off',true),('stfu',true)
on conflict do nothing;
-- letters may be repeated, split by . * _ - or swapped for look-alikes (sh1t, f*u*c*k, @ss)
create or replace function public.fv_clean(t text) returns text language plpgsql stable security definer set search_path=public as $$
declare re text;
begin
  select string_agg(case when whole then '\m'||p||'\M' else p end,'|') into re from (
    select w.whole, (select string_agg(case when c=' ' then '\s+' else (case c when 'a' then '[a@4]' when 'e' then '[e3]' when 'i' then '[i1!]' when 'o' then '[o0]' when 's' then '[s$5]' when 't' then '[t7+]' when 'u' then '[uv]' else c end)||'+' end,'[.*_-]?' order by n)
      from regexp_split_to_table(w.word,'') with ordinality x(c,n)) p
    from bad_words w) q;
  if re is null then return t; end if;
  return regexp_replace(t,re,'****','gi');
end $$;
create or replace function public.name_ok(p_name text) returns boolean language sql stable security definer set search_path=public as $$
  select fv_clean(translate(p_name,'_',' '))=translate(p_name,'_',' ') $$;

create or replace function public.chat_send(p_ch text, p_body text) returns bigint
language plpgsql security definer set search_path=public as $$
declare b text := btrim(p_body); me uuid := auth.uid(); nid bigint; a text; c text; mu timestamptz;
begin
  if me is null then raise exception 'not signed in'; end if;
  if length(b)<1 or length(b)>140 then raise exception 'Message must be 1-140 characters'; end if;
  select mute_until into mu from sanctions where uid=me and mute_until>now();
  if mu is not null then raise exception 'You are muted for % more min', ceil(extract(epoch from mu-now())/60); end if;
  if exists(select 1 from chat_msgs where uid=me and ts>now()-interval '1 second') then raise exception 'Slow down'; end if;
  if p_ch='g' then null;
  elsif p_ch like 'c:%' then if fv_my_clan() is null or p_ch<>'c:'||fv_my_clan()::text then raise exception 'Not in that clan'; end if;
  elsif p_ch like 'd:%' then
    a := split_part(p_ch,':',2); c := split_part(p_ch,':',3);
    if not (me::text in (a,c)) or a>=c or p_ch<>'d:'||a||':'||c or not exists(select 1 from auth.users where id::text=(case when a=me::text then c else a end)) then raise exception 'Bad chat'; end if;
  else raise exception 'Bad chat'; end if;
  insert into chat_msgs(ch,uid,name,body) values(p_ch,me,fv_uname(me),fv_clean(b)) returning id into nid;
  if random()<0.02 then delete from chat_msgs where ts<now()-interval '7 days'; end if;
  return nid;
end $$;

create or replace function public.clan_create(p_name text, p_flag jsonb, p_priv boolean, p_rr int) returns uuid
language plpgsql security definer set search_path=public as $$
declare n text := btrim(p_name); cid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if fv_my_clan() is not null then raise exception 'Leave your clan first'; end if;
  if length(n)<3 or length(n)>20 then raise exception 'Name must be 3-20 letters'; end if;
  if not name_ok(n) then raise exception 'Pick a clean name'; end if;
  if exists(select 1 from clans where lower(name)=lower(n)) then raise exception 'Name taken'; end if;
  delete from clan_members where uid=auth.uid();
  insert into clans(name,flag,priv,min_rank,leader) values(n,coalesce(p_flag,'{}'),coalesce(p_priv,true),least(greatest(coalesce(p_rr,25),1),25),auth.uid()) returning id into cid;
  insert into clan_members(uid,clan_id,role) values(auth.uid(),cid,'leader');
  return cid;
end $$;

-- 3. RANKS: the server keeps stars, wins and arena points. The game only reports battles ------------
create table if not exists public.ranks(uid uuid primary key, stars int not null default 0, streak int not null default 0, wins int not null default 0, ap int not null default 0,
  season int, prev_season int, prev_ap int not null default 0, claimed int, updated_at timestamptz default now());
create table if not exists public.battles(id uuid primary key default gen_random_uuid(), uid uuid not null, kind text not null, match_id uuid, started_at timestamptz not null default now(), done_at timestamptz, won boolean, counted boolean);
create index if not exists battles_u on public.battles(uid, started_at desc);
create index if not exists battles_m on public.battles(match_id);
alter table public.ranks enable row level security;
alter table public.battles enable row level security;
revoke all on public.ranks, public.battles from anon, authenticated;

create or replace function public.fv_season() returns int language sql stable as $$ select floor((extract(epoch from now())/86400-4)/7)::int $$;
-- stars -> internal rank 1..25 (18 ranks of 5 stars, 4 of 8, 3 of 10)
create or replace function public.fv_rk(s int) returns int language sql immutable as $$
  select least(25, case when s<90 then s/5+1 when s<122 then 19+(s-90)/8 else 23+(s-122)/10 end) $$;

-- accounts from before this update keep what they had (once: only while the table is empty)
insert into public.ranks(uid,stars,wins,ap,season)
  select s.user_id, least(152,greatest(0,floor(coalesce((s.data->>'stars')::numeric,0))))::int, least(100000,greatest(0,floor(coalesce((s.data->>'wins')::numeric,0))))::int,
    case when (s.data->>'apSeason')::numeric=fv_season() then least(5000,greatest(0,floor(coalesce((s.data->>'ap')::numeric,0))))::int else 0 end, fv_season()
  from public.saves s where not exists(select 1 from public.ranks) on conflict do nothing;

create or replace function public.fv_rank_row(p uuid) returns public.ranks language plpgsql security definer set search_path=public as $$
declare r ranks; cur int := fv_season();
begin
  insert into ranks(uid,season) values(p,cur) on conflict do nothing;
  select * into r from ranks where uid=p for update;
  if coalesce(r.season,0)<cur then
    update ranks set prev_season=season, prev_ap=ap, ap=0, season=cur where uid=p returning * into r;
  end if;
  return r;
end $$;
create or replace function public.fv_rank_json(p uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare r ranks; begin r := fv_rank_row(p);
  return jsonb_build_object('stars',r.stars,'streak',r.streak,'wins',r.wins,'ap',r.ap,'season',r.season); end $$;
create or replace function public.fv_apply(p uuid, p_won boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  perform fv_rank_row(p);
  if p_won then update ranks set streak=streak+1, stars=least(152,stars+case when streak+1>=3 then 2 else 1 end), wins=wins+1, ap=least(5000,ap+1), updated_at=now() where uid=p;
  else update ranks set streak=0, stars=greatest(0,stars-1), updated_at=now() where uid=p; end if;
end $$;

-- live matches: 1V1 and 2V2 (a and a2 against b and b2; an empty a2/b2 is a saved mech)
alter table public.arena_matches add column if not exists kind text not null default '1v1';
alter table public.arena_matches add column if not exists a2 uuid;
alter table public.arena_matches add column if not exists b2 uuid;
alter table public.arena_matches add column if not exists a2_name text;
alter table public.arena_matches add column if not exists b2_name text;
alter table public.arena_matches add column if not exists a2_build jsonb;
alter table public.arena_matches add column if not exists b2_build jsonb;
alter table public.arena_matches add column if not exists ranked boolean not null default true;
alter table public.arena_matches add column if not exists winner text;
alter table public.arena_matches alter column b drop not null;
create table if not exists public.live_seen(match_id uuid not null references public.arena_matches(id) on delete cascade, uid uuid not null, at timestamptz not null default now(), claim boolean, primary key(match_id,uid));
alter table public.live_seen enable row level security;
revoke all on public.live_seen from anon, authenticated;
drop policy if exists "match read" on public.arena_matches;
create policy "match read" on public.arena_matches for select to authenticated using (auth.uid() in (a, b, a2, b2));
drop policy if exists "moves read" on public.arena_moves;
create policy "moves read" on public.arena_moves for select to authenticated using (exists (select 1 from public.arena_matches m where m.id = match_id and auth.uid() in (m.a, m.b, m.a2, m.b2)));
drop policy if exists "moves write" on public.arena_moves;
create policy "moves write" on public.arena_moves for insert to authenticated with check (sender = auth.uid() and exists (select 1 from public.arena_matches m where m.id = match_id and auth.uid() in (m.a, m.b, m.a2, m.b2)));

create or replace function public.fv_team(m public.arena_matches, p uuid) returns text language sql immutable as $$
  select case when p in (m.a, coalesce(m.a2,m.a)) then 'A' when p in (m.b, coalesce(m.b2,m.b)) then 'B' end $$;

create or replace function public.fv_left(p_match uuid, p_uid uuid) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from arena_moves where match_id=p_match and sender=p_uid and payload->>'a'='gone') $$;

create or replace function public.battle_start(p_kind text, p_match uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); nid uuid; m arena_matches; o battles;
begin
  if me is null then raise exception 'not signed in'; end if;
  if p_match is not null then
    select * into m from arena_matches where id=p_match and me in (a,b,a2,b2);
    if not found then raise exception 'Match not found'; end if;
    select id into nid from battles where uid=me and match_id=p_match; if nid is not null then return nid; end if;
  end if;
  -- a ranked battle that was never finished (closed the game to dodge a loss) counts as a loss
  for o in select * from battles where uid=me and done_at is null for update loop
    update battles set done_at=now(), won=false, counted=true where id=o.id;
    if o.match_id is null or exists(select 1 from arena_matches x where x.id=o.match_id and x.ranked and x.winner is null) then perform fv_apply(me,false); end if;
  end loop;
  insert into battles(uid,kind,match_id) values(me,left(coalesce(p_kind,'1v1'),8),p_match) returning id into nid;
  if random()<0.02 then delete from battles where started_at<now()-interval '14 days'; delete from arena_matches where created_at<now()-interval '2 days'; end if;
  return nid;
end $$;

create or replace function public.fv_live_finish(p_match uuid, p_win text) returns void language plpgsql security definer set search_path=public as $$
declare m arena_matches; b battles; t text; pairs int;
begin
  select * into m from arena_matches where id=p_match for update; if m.winner is not null then return; end if;
  update arena_matches set winner=p_win where id=p_match;
  -- the same two players can only move each other's rank 15 times a day, so accounts can't feed each other wins
  select count(*) into pairs from arena_matches x where x.winner in ('A','B') and x.ranked and x.id<>p_match and x.created_at>now()-interval '1 day' and fv_team(x,m.a)<>fv_team(x,m.b);
  for b in select * from battles where match_id=p_match and done_at is null for update loop
    t := case when fv_left(m.id,b.uid) then 'left' else fv_team(m,b.uid) end;
    update battles set done_at=now(), won=(t=p_win), counted=(m.ranked and p_win in ('A','B') and pairs<15) where id=b.id;
    if m.ranked and p_win in ('A','B') and pairs<15 then perform fv_apply(b.uid, t=p_win); end if;
  end loop;
end $$;

create or replace function public.battle_end(p_id uuid, p_won boolean) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); b battles; m arena_matches; t text; opp uuid[]; ok boolean := true;
begin
  select * into b from battles where id=p_id and uid=me for update; if not found then raise exception 'Battle not found'; end if;
  if b.done_at is null and b.match_id is null then
    if p_won and (now()-b.started_at<interval '15 seconds' or (select count(*) from battles where uid=me and won and counted and done_at>now()-interval '1 hour')>=40) then ok := false; end if;
    update battles set done_at=now(), won=p_won, counted=ok where id=p_id;
    if ok then perform fv_apply(me,p_won); end if;
  elsif b.done_at is null then
    select * into m from arena_matches where id=b.match_id for update; t := fv_team(m,me);
    if m.winner is null and not p_won and m.kind='2v2' and fv_left(m.id,me) and exists(select 1 from unnest(case when t='A' then array[m.a,m.a2] else array[m.b,m.b2] end) x where x is not null and x<>me and not fv_left(m.id,x)) then
      update battles set done_at=now(), won=false, counted=m.ranked where id=b.id; if m.ranked then perform fv_apply(me,false); end if;
      return fv_rank_json(me)||'{"counted":true}';
    end if;
    insert into live_seen(match_id,uid,claim) values(m.id,me,p_won) on conflict(match_id,uid) do update set at=now(), claim=p_won;
    if m.winner is null then
      opp := array_remove(case when t='A' then array[m.b,m.b2] else array[m.a,m.a2] end, null);
      if not p_won then perform fv_live_finish(m.id, case when t='A' then 'B' else 'A' end);
      elsif cardinality(opp)=0 then
        if now()-b.started_at>interval '15 seconds' then perform fv_live_finish(m.id,t); else perform fv_live_finish(m.id,'X'); end if;
      elsif exists(select 1 from live_seen where match_id=m.id and uid=any(opp) and claim) then perform fv_live_finish(m.id,'X');   -- both sides say they won: nobody's rank moves
      elsif not exists(select 1 from live_seen where match_id=m.id and uid=any(opp) and at>now()-interval '40 seconds') and m.created_at<now()-interval '40 seconds' then perform fv_live_finish(m.id,t);
      else return fv_rank_json(me)||'{"pending":true}'; end if;
    end if;
  end if;
  select * into b from battles where id=p_id;
  return fv_rank_json(me)||jsonb_build_object('counted',coalesce(b.counted,false));
end $$;

-- what everyone sees (leaderboard, clans, friends) always comes from the ranks table, whatever the game sends
create or replace function public.fv_player_name() returns trigger language plpgsql security definer set search_path=public as $$
declare r ranks;
begin
  r := fv_rank_row(new.uid);
  new.name := fv_uname(new.uid); new.seen_at := now(); new.rk := fv_rk(r.stars); new.wins := r.wins; new.ap := r.ap;
  new.season := r.season; new.prev_season := r.prev_season; new.prev_ap := r.prev_ap;
  return new; end $$;

-- last week's placement, paid once
create or replace function public.season_claim() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); r ranks; p int; pl int; cid uuid; mine bigint; cpl int;
begin
  r := fv_rank_row(me); p := r.season-1;
  if coalesce(r.claimed,0)>=p then return null; end if;
  update ranks set claimed=p where uid=me;
  if coalesce(r.prev_season,0)<>p then return null; end if;
  if r.prev_ap>0 then
    select 1+count(*) into pl from ranks x where x.uid<>me and (case when x.season=p then x.ap when x.prev_season=p then x.prev_ap else 0 end)>r.prev_ap;
  end if;
  select clan_id into cid from clan_members where uid=me and role in ('leader','member');
  if cid is not null then
    with t as (select c.clan_id, sum(case when x.season=p then x.ap when x.prev_season=p then x.prev_ap else 0 end) s from clan_members c join ranks x on x.uid=c.uid where c.role in ('leader','member') group by 1)
    select (select s from t where clan_id=cid), 1+(select count(*) from t where s>(select s from t where clan_id=cid)) into mine,cpl;
    if coalesce(mine,0)<=0 then cpl := null; end if;
  end if;
  return jsonb_build_object('season',p,'place',pl,'clan',cpl);
end $$;

-- 4. LIVE MATCH TRAFFIC ------------------------------------------------------------------------------
create or replace function public.live_poll(p_match uuid, p_after bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid();
begin
  if not exists(select 1 from arena_matches where id=p_match and me in (a,b,a2,b2)) then raise exception 'Match not found'; end if;
  insert into live_seen(match_id,uid) values(p_match,me) on conflict(match_id,uid) do update set at=now();
  return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'s',sender,'q',seq,'p',payload) order by id),'[]') from (select * from arena_moves where match_id=p_match and id>p_after and (sender<>me or payload->>'a'='gone') order by id limit 200) x);
end $$;
-- a player who stopped answering for 70 seconds is out; the server writes it into the match so everyone sees the same thing
create or replace function public.live_gone(p_match uuid, p_uid uuid) returns boolean language plpgsql security definer set search_path=public as $$
declare m arena_matches; me uuid := auth.uid(); s timestamptz;
begin
  select * into m from arena_matches where id=p_match and me in (a,b,a2,b2) for update; if not found or p_uid not in (m.a,m.b,m.a2,m.b2) then return false; end if;
  if exists(select 1 from arena_moves where match_id=p_match and sender=p_uid and payload->>'a'='gone') then return true; end if;
  select at into s from live_seen where match_id=p_match and uid=p_uid;
  if coalesce(s,m.created_at)>now()-interval '70 seconds' then return false; end if;
  insert into arena_moves(match_id,sender,seq,payload) values(p_match,p_uid,100000,'{"a":"gone"}');
  return true;
end $$;

-- 5. LIVE 2V2 QUEUE: real players first, saved mechs fill the gaps after 30 seconds -----------------
create table if not exists public.t2_queue(id uuid primary key default gen_random_uuid(), uids uuid[] not null, members jsonb not null, created_at timestamptz not null default now(), seen_at timestamptz not null default now(), match_id uuid);
alter table public.t2_queue enable row level security;
revoke all on public.t2_queue from anon, authenticated;

create or replace function public.fv_t2_match(p_id uuid, p_force boolean) returns uuid language plpgsql security definer set search_path=public as $$
declare q t2_queue; o t2_queue; A jsonb := '[]'; B jsonb := '[]'; ids uuid[]; us uuid[]; mid uuid; f jsonb; n int;
begin
  perform pg_advisory_xact_lock(771122);
  select * into q from t2_queue where id=p_id; if not found or q.match_id is not null then return q.match_id; end if;
  ids := array[q.id]; us := q.uids; A := q.members;
  -- first try to fill 4 seats; parties stay together on one side
  for o in select * from t2_queue where match_id is null and id<>p_id and seen_at>now()-interval '9 seconds' order by created_at loop
    if o.uids && us then continue; end if;
    n := cardinality(o.uids);
    if n=2 and jsonb_array_length(B)=0 then B := o.members; ids := ids||o.id; us := us||o.uids;
    elsif n=1 and jsonb_array_length(A)<2 and jsonb_array_length(B)>0 then A := A||o.members; ids := ids||o.id; us := us||o.uids;
    elsif n=1 and jsonb_array_length(B)<2 then B := B||o.members; ids := ids||o.id; us := us||o.uids;
    end if;
    exit when cardinality(us)=4;
  end loop;
  if cardinality(us)<4 and not p_force then return null; end if;
  if cardinality(us)=1 then return null; end if;
  -- saved mechs of other players take the empty seats
  while jsonb_array_length(A)<2 or jsonb_array_length(B)<2 loop
    select jsonb_build_object('name',coalesce(name,'PILOT'),'build',build) into f from arena_players where user_id<>all(us) and build ? 'sel' order by random() limit 1;
    if f is null then f := (case when jsonb_array_length(A)<2 then A->0 else A->(jsonb_array_length(B)) end)-'uid'; end if;
    if jsonb_array_length(A)<2 then A := A||jsonb_build_array(f); else B := B||jsonb_build_array(f); end if; f := null;
  end loop;
  insert into arena_matches(kind,a,a_name,a_build,a2,a2_name,a2_build,b,b_name,b_build,b2,b2_name,b2_build,seed,a_stars,b_stars) values('2v2',
    (A->0->>'uid')::uuid,A->0->>'name',A->0->'build',(A->1->>'uid')::uuid,A->1->>'name',A->1->'build',
    (B->0->>'uid')::uuid,B->0->>'name',B->0->'build',(B->1->>'uid')::uuid,B->1->>'name',B->1->'build',floor(random()*2000000000)::bigint,0,0) returning id into mid;
  update t2_queue set match_id=mid where id=any(ids);
  return mid;
end $$;

create or replace function public.t2_join(p_build jsonb, p_party bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); v invites; nid uuid; mid uuid; mem jsonb; us uuid[];
begin
  if me is null then raise exception 'not signed in'; end if;
  mem := jsonb_build_array(jsonb_build_object('uid',me,'name',fv_uname(me),'build',p_build)); us := array[me];
  if p_party is not null then
    select * into v from invites where id=p_party and kind='2v2' and src=me and status in ('acc','queue','go');
    if not found then raise exception 'Party is gone'; end if;
    mem := mem||jsonb_build_array(jsonb_build_object('uid',v.dst,'name',fv_uname(v.dst),'build',v.dst_build)); us := us||v.dst;
  end if;
  delete from t2_queue where uids && us or created_at<now()-interval '5 minutes';
  insert into t2_queue(uids,members) values(us,mem) returning id into nid;
  mid := fv_t2_match(nid,false);
  return (select to_jsonb(m) from arena_matches m where m.id=mid);
end $$;
create or replace function public.t2_poll() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); q t2_queue; mid uuid;
begin
  update t2_queue set seen_at=now() where me=any(uids) returning * into q;
  if not found then return '{"none":true}'; end if;
  mid := q.match_id;
  if mid is null and q.uids[1]=me then mid := fv_t2_match(q.id, q.created_at<now()-interval '30 seconds'); end if;
  if mid is not null then return (select to_jsonb(m) from arena_matches m where m.id=mid); end if;
  if q.uids[1]=me and q.created_at<now()-interval '32 seconds' then delete from t2_queue where id=q.id; return '{"alone":true}'; end if;
  return null;
end $$;
create or replace function public.t2_leave() returns jsonb language plpgsql security definer set search_path=public as $$
declare q t2_queue;
begin
  select * into q from t2_queue where auth.uid()=any(uids); if not found then return null; end if;
  if q.match_id is not null then return (select to_jsonb(m) from arena_matches m where m.id=q.match_id); end if;
  delete from t2_queue where id=q.id; return null;
end $$;

-- invited 1V1s are private: no rank, points or rewards
create or replace function public.invite_answer(p_id bigint, p_ok boolean, p_build jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare v invites; mid uuid;
begin
  select * into v from invites where id=p_id and dst=auth.uid() and status='open' for update;
  if not found or v.created_at<now()-interval '60 seconds' then raise exception 'Invitation expired'; end if;
  if not p_ok then update invites set status='dec' where id=p_id; return null; end if;
  if v.kind='1v1' then
    insert into arena_matches(a,b,a_name,b_name,a_build,b_build,a_stars,b_stars,seed,ranked)
      values(v.src,v.dst,v.src_name,fv_uname(v.dst),v.src_build,p_build,0,0,floor(random()*2000000000)::bigint,false) returning id into mid;
  end if;
  update invites set status='acc', match_id=mid, dst_build=p_build, dst_name=fv_uname(v.dst) where id=p_id;
  return jsonb_build_object('kind',v.kind,'name',v.src_name,'build',v.src_build,'match',(select to_jsonb(m) from arena_matches m where m.id=mid));
end $$;

-- 6. DAILY SAVE BACKUPS (kept 7 days) ----------------------------------------------------------------
create table if not exists public.save_backups(uid uuid not null, day date not null default current_date, data jsonb not null, primary key(uid,day));
alter table public.save_backups enable row level security;
revoke all on public.save_backups from anon, authenticated;
create or replace function public.fv_backup() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from save_backups where uid=old.user_id and day=current_date) then
    insert into save_backups(uid,data) values(old.user_id,old.data) on conflict do nothing;
    delete from save_backups where uid=old.user_id and day<current_date-7;
  end if;
  return new;
end $$;
drop trigger if exists fv_z_backup on public.saves;
create trigger fv_z_backup before update on public.saves for each row execute function public.fv_backup();

-- owner: put a player's save back to an earlier day (p_days: 0 = start of today, 1 = yesterday ...). Use it in the SQL Editor:  select save_restore('NAME', 1);
create or replace function public.save_restore(p_name text, p_days int) returns text language plpgsql security definer set search_path=public,auth as $$
declare u uuid; b save_backups;
begin
  if auth.uid() is not null and not fv_is_owner(auth.uid()) then raise exception 'Owner only'; end if;
  select id into u from auth.users where lower(email)=lower(p_name)||'@players.forgedvanguards.game'; if u is null then raise exception 'Player not found'; end if;
  select * into b from save_backups where uid=u and day<=current_date-p_days order by day desc limit 1; if not found then raise exception 'No backup that old'; end if;
  update wallets set cr=greatest(0,floor(coalesce((b.data->>'cr')::numeric,0))), tk=greatest(0,floor(coalesce((b.data->>'tk')::numeric,0))), items=fv_count_items(b.data) where uid=u;
  update saves set data=b.data, updated_at=now() where user_id=u;
  insert into sanctions(uid,reload_at) values(u,now()) on conflict(uid) do update set reload_at=now();
  return 'Restored '||p_name||' to '||b.day;
end $$;
-- owner: everything that matters in one file (Settings > Backup in the game)
create or replace function public.admin_export() returns jsonb language plpgsql security definer set search_path=public,auth as $$
begin
  if not fv_is_owner(auth.uid()) then raise exception 'Owner only'; end if;
  return jsonb_build_object('made_at',now(),
    'accounts',(select jsonb_agg(jsonb_build_object('id',id,'email',email)) from auth.users),
    'saves',(select jsonb_agg(to_jsonb(s)) from saves s),'wallets',(select jsonb_agg(to_jsonb(s)) from wallets s),'ranks',(select jsonb_agg(to_jsonb(s)) from ranks s),
    'clans',(select jsonb_agg(to_jsonb(s)) from clans s),'clan_members',(select jsonb_agg(to_jsonb(s)) from clan_members s),'friends',(select jsonb_agg(to_jsonb(s)) from friends s),
    'market_listings',(select jsonb_agg(to_jsonb(s)) from market_listings s),'market_bids',(select jsonb_agg(to_jsonb(s)) from market_bids s),'market_deliveries',(select jsonb_agg(to_jsonb(s)) from market_deliveries s),
    'market_escrow',(select jsonb_agg(to_jsonb(s)) from market_escrow s),'news',(select jsonb_agg(to_jsonb(s)) from news s),'sanctions',(select jsonb_agg(to_jsonb(s)) from sanctions s));
end $$;

-- 7. ONE CHECK-IN instead of six separate ones: online status, invites, messages, friends, news, deliveries, rank, mutes and bans
create or replace function public.pulse(p jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); s sanctions; dm bigint := coalesce((p->>'dm')::bigint,-1); r jsonb;
begin
  if me is null then return null; end if;
  select * into s from sanctions where uid=me;
  if s.ban_until>now() then return jsonb_build_object('ban',s.ban_until); end if;
  insert into players(uid) values(me) on conflict(uid) do update set seen_at=now();
  if s.reload_at is not null and (p->>'rl')::timestamptz=s.reload_at then update sanctions set reload_at=null where uid=me; s.reload_at := null; end if;
  if random()<0.01 then perform fv_market_expire(); end if;
  r := jsonb_build_object('rk',fv_rank_json(me),'inv',invites_open(),
    'due',exists(select 1 from market_deliveries where uid=me),
    'fr',(select coalesce(jsonb_agg(jsonb_build_object('a',a,'b',b,'ok',ok)),'[]') from friends where me in (a,b)),
    'dm',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'ch',ch,'uid',uid,'name',name,'body',body) order by id),'[]') from (select * from chat_msgs where ch like 'd:%' and position(me::text in ch)>0 and id>dm order by id desc limit 100) x),
    'news',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'body',body,'cr',cr,'tk',tk) order by id),'[]') from (select * from news where id>coalesce((p->>'news')::bigint,0) order by id limit 20) x),
    'mute',s.mute_until,'rl',s.reload_at);
  if fv_is_owner(me) then r := r||jsonb_build_object('rep',(select coalesce(jsonb_agg(to_jsonb(x) order by id),'[]') from (select id,uid,by_name,name,msgs from reports where id>coalesce((p->>'rep')::bigint,0) order by id limit 20) x)); end if;
  return r;
end $$;

-- who may call what
do $$ declare f text; begin
  foreach f in array array['fv_ban_guard()','fv_clean(text)','fv_rank_row(uuid)','fv_rank_json(uuid)','fv_apply(uuid,boolean)','fv_live_finish(uuid,text)','fv_player_name()','fv_t2_match(uuid,boolean)','fv_backup()','fv_left(uuid,uuid)'] loop
    execute 'revoke execute on function public.'||f||' from public, anon, authenticated'; end loop;
  foreach f in array array['mod_act(uuid,text,int)','report_player(uuid)','chat_send(text,text)','clan_create(text,jsonb,boolean,int)','battle_start(text,uuid)','battle_end(uuid,boolean)','season_claim()','live_poll(uuid,bigint)','live_gone(uuid,uuid)',
    't2_join(jsonb,bigint)','t2_poll()','t2_leave()','invite_answer(bigint,boolean,jsonb)','save_restore(text,int)','admin_export()','pulse(jsonb)'] loop
    execute 'revoke execute on function public.'||f||' from public, anon'; execute 'grant execute on function public.'||f||' to authenticated'; end loop;
end $$;
grant execute on function public.name_ok(text) to anon, authenticated;
