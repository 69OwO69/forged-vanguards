-- Forged Vanguards: anti-cheat (currency), players, chat (global / clan / DMs), clans.
-- Run once in Supabase > SQL Editor. Safe to run again.

-- helpers ---------------------------------------------------------------
create or replace function public.fv_uname(p uuid) returns text
language sql stable security definer set search_path=public,auth as $$
  select coalesce((select upper(split_part(email,'@',1)) from auth.users
    where id=p and lower(email) like '%@players.forgedvanguards.game'),'PILOT') $$;
create or replace function public.fv_is_owner(p uuid) returns boolean
language sql stable security definer set search_path=public,auth as $$
  select exists(select 1 from auth.users where id=p and lower(email)='anju@players.forgedvanguards.game') $$;

-- 1. ANTI-CHEAT: the server keeps every account's coins (cr) and tokens (tk).
-- Gains come out of an allowance that refills over time; anything above it is cut and flagged.
create table if not exists public.wallets(uid uuid primary key, cr bigint not null default 0, tk bigint not null default 0,
  bank_cr double precision not null default 3000000, bank_tk double precision not null default 1500, at timestamptz not null default now());
create table if not exists public.cheat_flags(id bigserial primary key, uid uuid, at timestamptz default now(),
  sent_cr bigint, kept_cr bigint, sent_tk bigint, kept_tk bigint);
alter table public.wallets enable row level security;
alter table public.cheat_flags enable row level security;
revoke all on public.wallets, public.cheat_flags from anon, authenticated;

create or replace function public.fv_save_guard() returns trigger
language plpgsql security definer set search_path=public as $$
declare w wallets; ncr bigint; ntk bigint; dt double precision; bcr double precision; btk double precision; gcr bigint; gtk bigint;
begin
  ncr := greatest(0, floor(coalesce((new.data->>'cr')::numeric,0)))::bigint;
  ntk := greatest(0, floor(coalesce((new.data->>'tk')::numeric,0)))::bigint;
  if fv_is_owner(new.user_id) then
    insert into wallets(uid,cr,tk) values(new.user_id,ncr,ntk) on conflict(uid) do update set cr=ncr,tk=ntk,at=now();
    return new;
  end if;
  select * into w from wallets where uid=new.user_id for update;
  if not found then
    if tg_op='UPDATE' then            -- account from before the check: trust what it had
      w.cr := greatest(0, floor(coalesce((old.data->>'cr')::numeric,0)))::bigint;
      w.tk := greatest(0, floor(coalesce((old.data->>'tk')::numeric,0)))::bigint;
    else w.cr := 10000; w.tk := 100; end if;
    w.bank_cr := 3000000; w.bank_tk := 1500; w.at := now();
    insert into wallets(uid,cr,tk,bank_cr,bank_tk,at) values(new.user_id,w.cr,w.tk,w.bank_cr,w.bank_tk,w.at);
  end if;
  dt := greatest(0, extract(epoch from now()-w.at));
  bcr := least(3000000, w.bank_cr + dt*300);   -- refills about 1M coins an hour
  btk := least(1500, w.bank_tk + dt*0.3);      -- refills about 1,000 tokens an hour
  gcr := ncr - w.cr; gtk := ntk - w.tk;
  if gcr > bcr or gtk > btk then
    insert into cheat_flags(uid,sent_cr,kept_cr,sent_tk,kept_tk)
      values(new.user_id,ncr,least(ncr,w.cr+floor(bcr)::bigint),ntk,least(ntk,w.tk+floor(btk)::bigint));
  end if;
  if gcr > bcr then ncr := w.cr + floor(bcr)::bigint; gcr := ncr - w.cr; end if;
  if gtk > btk then ntk := w.tk + floor(btk)::bigint; gtk := ntk - w.tk; end if;
  new.data := jsonb_set(jsonb_set(new.data,'{cr}',to_jsonb(ncr)),'{tk}',to_jsonb(ntk));
  update wallets set cr=ncr, tk=ntk, bank_cr=bcr-greatest(gcr,0), bank_tk=btk-greatest(gtk,0), at=now() where uid=new.user_id;
  return new;
end $$;
drop trigger if exists fv_save_guard on public.saves;
create trigger fv_save_guard before insert or update on public.saves for each row execute function public.fv_save_guard();
-- no deleting a save to reset the check
drop policy if exists "fv no delete" on public.saves;
revoke delete on public.saves from authenticated;

-- 2. PLAYERS (who is online, for chat and clans) --------------------------
create table if not exists public.players(uid uuid primary key default auth.uid(), name text, rk int default 1, wins int default 0, ap int default 0, seen_at timestamptz default now());
alter table public.players enable row level security;
drop policy if exists "players read" on public.players;
create policy "players read" on public.players for select to authenticated using (true);
drop policy if exists "players write own" on public.players;
create policy "players write own" on public.players for all to authenticated using (uid=auth.uid()) with check (uid=auth.uid());
grant select, insert, update on public.players to authenticated;
create or replace function public.fv_player_name() returns trigger language plpgsql security definer set search_path=public as $$
begin new.name := fv_uname(new.uid); new.seen_at := now();
  new.rk := least(greatest(coalesce(new.rk,1),1),25); new.wins := greatest(coalesce(new.wins,0),0); new.ap := greatest(coalesce(new.ap,0),0); return new; end $$;
drop trigger if exists fv_player_name on public.players;
create trigger fv_player_name before insert or update on public.players for each row execute function public.fv_player_name();

-- 3. CLANS ------------------------------------------------------------------
create table if not exists public.clans(id uuid primary key default gen_random_uuid(), name text not null, flag jsonb default '{}'::jsonb,
  priv boolean default true, min_rank int default 25, leader uuid not null, created_at timestamptz default now());
create unique index if not exists clans_name_u on public.clans(lower(name));
create table if not exists public.clan_members(uid uuid primary key, clan_id uuid not null references public.clans(id) on delete cascade,
  role text not null check (role in ('leader','member','request')), joined_at timestamptz default now());
alter table public.clans enable row level security;
alter table public.clan_members enable row level security;
drop policy if exists "clans read" on public.clans;
create policy "clans read" on public.clans for select to authenticated using (true);
drop policy if exists "members read" on public.clan_members;
create policy "members read" on public.clan_members for select to authenticated using (true);
revoke insert, update, delete on public.clans, public.clan_members from anon, authenticated;
grant select on public.clans, public.clan_members to authenticated;

create or replace function public.fv_my_clan() returns uuid language sql stable security definer set search_path=public as $$
  select clan_id from clan_members where uid=auth.uid() and role in ('leader','member') $$;

create or replace function public.clan_create(p_name text, p_flag jsonb, p_priv boolean, p_rr int) returns uuid
language plpgsql security definer set search_path=public as $$
declare n text := btrim(p_name); cid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if fv_my_clan() is not null then raise exception 'Leave your clan first'; end if;
  if length(n)<3 or length(n)>20 then raise exception 'Name must be 3-20 letters'; end if;
  if exists(select 1 from clans where lower(name)=lower(n)) then raise exception 'Name taken'; end if;
  delete from clan_members where uid=auth.uid();
  insert into clans(name,flag,priv,min_rank,leader) values(n,coalesce(p_flag,'{}'),coalesce(p_priv,true),least(greatest(coalesce(p_rr,25),1),25),auth.uid()) returning id into cid;
  insert into clan_members(uid,clan_id,role) values(auth.uid(),cid,'leader');
  return cid;
end $$;

create or replace function public.clan_join(p_clan uuid) returns text
language plpgsql security definer set search_path=public as $$
declare c clans;
begin
  if fv_my_clan() is not null then raise exception 'Leave your clan first'; end if;
  select * into c from clans where id=p_clan; if not found then raise exception 'Clan not found'; end if;
  if (select count(*) from clan_members where clan_id=p_clan and role<>'request')>=24 then raise exception 'This clan is full'; end if;
  delete from clan_members where uid=auth.uid();
  insert into clan_members(uid,clan_id,role) values(auth.uid(),p_clan,case when c.priv then 'request' else 'member' end);
  return case when c.priv then 'request' else 'member' end;
end $$;

create or replace function public.clan_leave() returns void
language plpgsql security definer set search_path=public as $$
declare m clan_members; nx uuid;
begin
  select * into m from clan_members where uid=auth.uid(); if not found then return; end if;
  delete from clan_members where uid=auth.uid();
  if m.role='leader' then
    select uid into nx from clan_members where clan_id=m.clan_id and role='member' order by joined_at limit 1;
    if nx is null then delete from clans where id=m.clan_id;
    else update clan_members set role='leader' where uid=nx; update clans set leader=nx where id=m.clan_id; end if;
  end if;
end $$;

create or replace function public.clan_answer(p_uid uuid, p_ok boolean) returns void
language plpgsql security definer set search_path=public as $$
declare cid uuid;
begin
  select clan_id into cid from clan_members where uid=auth.uid() and role='leader'; if cid is null then raise exception 'Only the leader can do that'; end if;
  if p_ok then
    if (select count(*) from clan_members where clan_id=cid and role<>'request')>=24 then raise exception 'This clan is full'; end if;
    update clan_members set role='member', joined_at=now() where uid=p_uid and clan_id=cid and role='request';
  else delete from clan_members where uid=p_uid and clan_id=cid and role='request'; end if;
end $$;

create or replace function public.clan_kick(p_uid uuid) returns void
language plpgsql security definer set search_path=public as $$
declare cid uuid;
begin
  select clan_id into cid from clan_members where uid=auth.uid() and role='leader'; if cid is null then raise exception 'Only the leader can do that'; end if;
  delete from clan_members where uid=p_uid and clan_id=cid and role<>'leader';
end $$;

create or replace function public.clan_edit(p_flag jsonb, p_priv boolean, p_rr int) returns void
language plpgsql security definer set search_path=public as $$
begin
  update clans set flag=coalesce(p_flag,flag), priv=coalesce(p_priv,priv), min_rank=least(greatest(coalesce(p_rr,min_rank),1),25)
   where leader=auth.uid();
end $$;

-- 4. CHAT: 'g' = global, 'c:<clan id>' = clan, 'd:<id>:<id>' = DM (ids sorted) ----------
create table if not exists public.chat_msgs(id bigserial primary key, ch text not null, uid uuid not null, name text, body text not null, ts timestamptz default now());
create index if not exists chat_ch_id on public.chat_msgs(ch,id);
alter table public.chat_msgs enable row level security;
drop policy if exists "chat read" on public.chat_msgs;
create policy "chat read" on public.chat_msgs for select to authenticated using (
  ch='g' or ch='c:'||fv_my_clan()::text or (ch like 'd:%' and position(auth.uid()::text in ch)>0));
revoke insert, update, delete on public.chat_msgs from anon, authenticated;
grant select on public.chat_msgs to authenticated;

create or replace function public.chat_send(p_ch text, p_body text) returns bigint
language plpgsql security definer set search_path=public as $$
declare b text := btrim(p_body); me uuid := auth.uid(); nid bigint; a text; c text;
begin
  if me is null then raise exception 'not signed in'; end if;
  if length(b)<1 or length(b)>140 then raise exception 'Message must be 1-140 characters'; end if;
  if exists(select 1 from chat_msgs where uid=me and ts>now()-interval '1 second') then raise exception 'Slow down'; end if;
  if p_ch='g' then null;
  elsif p_ch like 'c:%' then if fv_my_clan() is null or p_ch<>'c:'||fv_my_clan()::text then raise exception 'Not in that clan'; end if;
  elsif p_ch like 'd:%' then
    a := split_part(p_ch,':',2); c := split_part(p_ch,':',3);
    if not (me::text in (a,c)) or a>=c or not exists(select 1 from auth.users where id::text=(case when a=me::text then c else a end)) then raise exception 'Bad chat'; end if;
  else raise exception 'Bad chat'; end if;
  insert into chat_msgs(ch,uid,name,body) values(p_ch,me,fv_uname(me),b) returning id into nid;
  if random()<0.02 then delete from chat_msgs where ts<now()-interval '7 days'; end if;
  return nid;
end $$;

grant execute on function public.clan_create(text,jsonb,boolean,int), public.clan_join(uuid), public.clan_leave(), public.clan_answer(uuid,boolean),
  public.clan_kick(uuid), public.clan_edit(jsonb,boolean,int), public.chat_send(text,text), public.fv_my_clan() to authenticated;
revoke execute on function public.fv_save_guard(), public.fv_uname(uuid), public.fv_is_owner(uuid) from anon, authenticated;
