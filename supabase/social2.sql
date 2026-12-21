-- Forged Vanguards part 2: item check, real black market, friends, battle/party invites, real seasons, news mail.
-- Run AFTER social.sql. Safe to run again.

-- 1. ITEM CHECK + MARKET ESCROW in the save guard ----------------------------------
alter table public.wallets add column if not exists items int;
alter table public.wallets add column if not exists bank_it double precision not null default 1000;
create table if not exists public.market_escrow(uid uuid, u bigint, primary key(uid,u));
alter table public.market_escrow enable row level security;
revoke all on public.market_escrow from anon, authenticated;

create or replace function public.fv_count_items(d jsonb) returns int language sql immutable as $$
  select coalesce(sum(case when jsonb_typeof(c.value)='array' then jsonb_array_length(c.value) else 0 end),0)::int
  from jsonb_each(case when jsonb_typeof(d->'xs')='object' then d->'xs' else '{}'::jsonb end) k,
       jsonb_each(case when jsonb_typeof(k.value)='object' then k.value else '{}'::jsonb end) c $$;

-- copies that were put on the market (or sold) can never come back in a save
create or replace function public.fv_strip_escrow(uid_ uuid, d jsonb) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare k text; i text; arr jsonb; keep jsonb; el jsonb; out jsonb := d;
begin
  if not exists(select 1 from market_escrow where uid=uid_) or jsonb_typeof(d->'xs')<>'object' then return d; end if;
  for k in select jsonb_object_keys(d->'xs') loop
    if jsonb_typeof(d->'xs'->k)<>'object' then continue; end if;
    for i in select jsonb_object_keys(d->'xs'->k) loop
      arr := d->'xs'->k->i; if jsonb_typeof(arr)<>'array' then continue; end if;
      keep := '[]'::jsonb;
      for el in select value from jsonb_array_elements(arr) loop
        if not exists(select 1 from market_escrow where uid=uid_ and u=coalesce((el->>'u')::bigint,-1)) then keep := keep || jsonb_build_array(el); end if;
      end loop;
      if jsonb_array_length(keep)<>jsonb_array_length(arr) then out := jsonb_set(out, array['xs',k,i], keep); end if;
    end loop;
  end loop;
  return out;
end $$;

create or replace function public.fv_save_guard() returns trigger
language plpgsql security definer set search_path=public as $$
declare w wallets; ncr bigint; ntk bigint; nit int; dt double precision; bcr double precision; btk double precision; bit double precision; gcr bigint; gtk bigint; git int;
begin
  new.data := fv_strip_escrow(new.user_id, new.data) - '_fv';
  ncr := greatest(0, floor(coalesce((new.data->>'cr')::numeric,0)))::bigint;
  ntk := greatest(0, floor(coalesce((new.data->>'tk')::numeric,0)))::bigint;
  nit := fv_count_items(new.data);
  if fv_is_owner(new.user_id) then
    insert into wallets(uid,cr,tk,items) values(new.user_id,ncr,ntk,nit) on conflict(uid) do update set cr=ncr,tk=ntk,items=nit,at=now();
    return new;
  end if;
  select * into w from wallets where uid=new.user_id for update;
  if not found then
    if tg_op='UPDATE' then
      w.cr := greatest(0, floor(coalesce((old.data->>'cr')::numeric,0)))::bigint;
      w.tk := greatest(0, floor(coalesce((old.data->>'tk')::numeric,0)))::bigint;
      w.items := fv_count_items(old.data);
    else w.cr := 10000; w.tk := 100; w.items := 3; end if;
    w.bank_cr := 3000000; w.bank_tk := 1500; w.bank_it := 1000; w.at := now();
    insert into wallets(uid,cr,tk,items,bank_cr,bank_tk,bank_it,at) values(new.user_id,w.cr,w.tk,w.items,w.bank_cr,w.bank_tk,w.bank_it,w.at);
  end if;
  if w.items is null then w.items := case when tg_op='UPDATE' then fv_count_items(old.data) else nit end; end if;
  dt := greatest(0, extract(epoch from now()-w.at));
  bcr := least(3000000, w.bank_cr + dt*300);
  btk := least(1500, w.bank_tk + dt*0.3);
  bit := least(1000, w.bank_it + dt*0.12);   -- about 430 new item copies an hour
  gcr := ncr - w.cr; gtk := ntk - w.tk; git := nit - w.items;
  if gcr > bcr or gtk > btk or git > bit then
    insert into cheat_flags(uid,sent_cr,kept_cr,sent_tk,kept_tk) values(new.user_id,ncr,least(ncr,w.cr+floor(bcr)::bigint),ntk,least(ntk,w.tk+floor(btk)::bigint));
  end if;
  if gcr > bcr then ncr := w.cr + floor(bcr)::bigint; gcr := ncr - w.cr; end if;
  if gtk > btk then ntk := w.tk + floor(btk)::bigint; gtk := ntk - w.tk; end if;
  new.data := jsonb_set(jsonb_set(new.data,'{cr}',to_jsonb(ncr)),'{tk}',to_jsonb(ntk));
  if git > bit and tg_op='UPDATE' then          -- too many new items at once: keep the old items, tell the game to reload
    new.data := jsonb_set(jsonb_set(jsonb_set(new.data,'{xs}',coalesce(old.data->'xs','{}')),'{own}',coalesce(old.data->'own','{}')),'{_fv}','"it"');
    nit := fv_count_items(new.data); git := nit - w.items;
  end if;
  update wallets set cr=ncr, tk=ntk, items=nit, bank_cr=bcr-greatest(gcr,0), bank_tk=btk-greatest(gtk,0), bank_it=bit-greatest(git,0), at=now() where uid=new.user_id;
  return new;
end $$;

-- 2. BLACK MARKET: real listings ----------------------------------------------------
create table if not exists public.market_listings(id bigserial primary key, seller uuid not null, seller_name text, k text not null, i int not null,
  sh boolean default false, cur text not null check (cur in ('cr','tk')), price bigint not null check (price>0), item jsonb not null, created_at timestamptz default now());
create index if not exists ml_item on public.market_listings(k,i,sh,cur,price);
create table if not exists public.market_deliveries(id bigserial primary key, uid uuid not null, cr bigint default 0, tk bigint default 0,
  k text, i int, item jsonb, note text, created_at timestamptz default now());
create table if not exists public.market_sales(id bigserial primary key, k text, i int, sh boolean, cur text, price bigint, seller_name text, buyer_name text, at timestamptz default now());
alter table public.market_listings enable row level security;
alter table public.market_deliveries enable row level security;
alter table public.market_sales enable row level security;
drop policy if exists "ml read" on public.market_listings;
create policy "ml read" on public.market_listings for select to authenticated using (true);
drop policy if exists "md read" on public.market_deliveries;
create policy "md read" on public.market_deliveries for select to authenticated using (uid=auth.uid());
drop policy if exists "ms read" on public.market_sales;
create policy "ms read" on public.market_sales for select to authenticated using (true);
revoke insert, update, delete on public.market_listings, public.market_deliveries, public.market_sales from anon, authenticated;
grant select on public.market_listings, public.market_deliveries, public.market_sales to authenticated;

create or replace function public.fv_market_expire() returns void language plpgsql security definer set search_path=public as $$
begin
  with x as (delete from market_listings where created_at < now()-interval '3 days' returning *)
  insert into market_deliveries(uid,k,i,item,note) select seller,k,i,item,'expired' from x;
end $$;

create or replace function public.market_list(p_k text, p_i int, p_u bigint, p_sh boolean, p_cur text, p_price bigint) returns bigint
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); d jsonb; arr jsonb; keep jsonb := '[]'; el jsonb; cp jsonb; nid bigint;
begin
  perform fv_market_expire();
  if p_k not in ('t','l','w','m') or p_price<1 or p_price>2000000000 or p_cur not in ('cr','tk') then raise exception 'Bad listing'; end if;
  if (select count(*) from market_listings where seller=me)>=20 then raise exception 'You already have 20 sell offers.'; end if;
  select data into d from saves where user_id=me for update; if d is null then raise exception 'Save not found'; end if;
  arr := d->'xs'->p_k->(p_i::text);
  if jsonb_typeof(arr)<>'array' then raise exception 'You don''t own that item'; end if;
  for el in select value from jsonb_array_elements(arr) loop
    if cp is null and (el->>'u')::bigint=p_u then cp := el; else keep := keep || jsonb_build_array(el); end if;
  end loop;
  if cp is null then raise exception 'You don''t own that copy'; end if;
  if jsonb_array_length(keep)=0 then
    d := d #- array['xs',p_k,p_i::text];
    d := jsonb_set(d, array['own',p_k], coalesce((select jsonb_agg(v) from jsonb_array_elements(d->'own'->p_k) v where v<>to_jsonb(p_i)),'[]'));
  else d := jsonb_set(d, array['xs',p_k,p_i::text], keep); end if;
  insert into market_escrow(uid,u) values(me,p_u) on conflict do nothing;
  update saves set data=d where user_id=me;
  insert into market_listings(seller,seller_name,k,i,sh,cur,price,item) values(me,fv_uname(me),p_k,p_i,coalesce(p_sh,false),p_cur,p_price,cp) returning id into nid;
  return nid;
end $$;

create or replace function public.market_buy(p_id bigint) returns jsonb
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); l market_listings; w wallets; net bigint;
begin
  perform fv_market_expire();
  select * into l from market_listings where id=p_id for update skip locked;
  if not found then raise exception 'Already sold'; end if;
  if l.seller=me then raise exception 'That is your own offer'; end if;
  select * into w from wallets where uid=me for update;
  if not found or (l.cur='cr' and w.cr<l.price) or (l.cur='tk' and w.tk<l.price) then raise exception 'Not enough %', case when l.cur='tk' then 'tokens' else 'coins' end; end if;
  update wallets set cr=cr-case when l.cur='cr' then l.price else 0 end, tk=tk-case when l.cur='tk' then l.price else 0 end,
    items=coalesce(items,0)+1 where uid=me;
  delete from market_listings where id=p_id;
  net := floor(l.price*0.8);
  insert into market_deliveries(uid,cr,tk,note) values(l.seller, case when l.cur='cr' then net else 0 end, case when l.cur='tk' then net else 0 end, 'sold:'||l.k||':'||l.i);
  insert into market_sales(k,i,sh,cur,price,seller_name,buyer_name) values(l.k,l.i,l.sh,l.cur,l.price,l.seller_name,fv_uname(me));
  return jsonb_build_object('k',l.k,'i',l.i,'sh',l.sh,'item',l.item,'price',l.price,'cur',l.cur,'seller',l.seller_name);
end $$;

create or replace function public.market_cancel(p_id bigint) returns void
language plpgsql security definer set search_path=public as $$
declare l market_listings;
begin
  delete from market_listings where id=p_id and seller=auth.uid() returning * into l;
  if l.id is null then raise exception 'Offer not found'; end if;
  insert into market_deliveries(uid,k,i,item,note) values(l.seller,l.k,l.i,l.item,'cancelled');
end $$;

-- the game collects coins/items owed to you; the anti-cheat allowance grows by the same amount
create or replace function public.market_claim() returns jsonb
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); r jsonb; c bigint; t bigint; n int;
begin
  perform fv_market_expire();
  with x as (delete from market_deliveries where uid=me returning *)
  select coalesce(jsonb_agg(to_jsonb(x)),'[]'), coalesce(sum(cr),0), coalesce(sum(tk),0), count(item) into r,c,t,n from x;
  update wallets set bank_cr=bank_cr+c, bank_tk=bank_tk+t, bank_it=bank_it+n where uid=me;
  return r;
end $$;

-- 3. FRIENDS ----------------------------------------------------------------------
create table if not exists public.friends(a uuid not null, b uuid not null, ok boolean default false, created_at timestamptz default now(), primary key(a,b));
alter table public.friends enable row level security;
drop policy if exists "friends read" on public.friends;
create policy "friends read" on public.friends for select to authenticated using (auth.uid() in (a,b));
revoke insert, update, delete on public.friends from anon, authenticated;
grant select on public.friends to authenticated;
create or replace function public.friend_req(p_uid uuid) returns text language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid();
begin
  if p_uid=me or not exists(select 1 from auth.users where id=p_uid) then raise exception 'Player not found'; end if;
  if exists(select 1 from friends where a=p_uid and b=me) then update friends set ok=true where a=p_uid and b=me; return 'ok'; end if;
  if exists(select 1 from friends where a=me and b=p_uid) then return 'sent'; end if;
  insert into friends(a,b) values(me,p_uid); return 'sent';
end $$;
create or replace function public.friend_answer(p_uid uuid, p_ok boolean) returns void language plpgsql security definer set search_path=public as $$
begin if p_ok then update friends set ok=true where a=p_uid and b=auth.uid(); else delete from friends where a=p_uid and b=auth.uid(); end if; end $$;
create or replace function public.friend_remove(p_uid uuid) returns void language plpgsql security definer set search_path=public as $$
begin delete from friends where (a=auth.uid() and b=p_uid) or (a=p_uid and b=auth.uid()); end $$;

-- 4. BATTLE (1V1) AND 2V2 PARTY INVITES ------------------------------------------
create table if not exists public.invites(id bigserial primary key, src uuid not null, dst uuid not null, src_name text, kind text not null check (kind in ('1v1','2v2')),
  src_build jsonb, dst_build jsonb, dst_name text, status text default 'open', match_id uuid, created_at timestamptz default now());
alter table public.invites enable row level security;
drop policy if exists "inv read" on public.invites;
create policy "inv read" on public.invites for select to authenticated using (auth.uid() in (src,dst));
revoke insert, update, delete on public.invites from anon, authenticated;
grant select on public.invites to authenticated;
create or replace function public.invite_send(p_to uuid, p_kind text, p_build jsonb) returns bigint language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); nid bigint;
begin
  if p_to=me or not exists(select 1 from auth.users where id=p_to) then raise exception 'Player not found'; end if;
  if exists(select 1 from invites where src=me and created_at>now()-interval '3 seconds') then raise exception 'Slow down'; end if;
  delete from invites where created_at<now()-interval '1 day';
  update invites set status='gone' where src=me and status='open';
  insert into invites(src,dst,src_name,kind,src_build) values(me,p_to,fv_uname(me),p_kind,p_build) returning id into nid;
  return nid;
end $$;
create or replace function public.invite_answer(p_id bigint, p_ok boolean, p_build jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare v invites; mid uuid;
begin
  select * into v from invites where id=p_id and dst=auth.uid() and status='open' for update;
  if not found or v.created_at<now()-interval '60 seconds' then raise exception 'Invitation expired'; end if;
  if not p_ok then update invites set status='dec' where id=p_id; return null; end if;
  if v.kind='1v1' then
    insert into arena_matches(a,b,a_name,b_name,a_build,b_build,a_stars,b_stars,seed)
      values(v.src,v.dst,v.src_name,fv_uname(v.dst),v.src_build,p_build,0,0,floor(random()*2000000000)::bigint) returning id into mid;
  end if;
  update invites set status='acc', match_id=mid, dst_build=p_build, dst_name=fv_uname(v.dst) where id=p_id;
  return jsonb_build_object('kind',v.kind,'name',v.src_name,'build',v.src_build,'match',(select to_jsonb(m) from arena_matches m where m.id=mid));
end $$;
create or replace function public.invite_status(p_id bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare v invites;
begin
  select * into v from invites where id=p_id and src=auth.uid(); if not found then return null; end if;
  return jsonb_build_object('status',v.status,'name',v.dst_name,'build',v.dst_build,'match',(select to_jsonb(m) from arena_matches m where m.id=v.match_id));
end $$;

-- 5. SEASONS: last week's arena points are kept for placement ---------------------
alter table public.players add column if not exists season int;
alter table public.players add column if not exists prev_season int;
alter table public.players add column if not exists prev_ap int default 0;
create or replace function public.fv_player_name() returns trigger language plpgsql security definer set search_path=public as $$
begin new.name := fv_uname(new.uid); new.seen_at := now();
  new.rk := least(greatest(coalesce(new.rk,1),1),25); new.wins := greatest(coalesce(new.wins,0),0); new.ap := least(greatest(coalesce(new.ap,0),0),5000);
  if tg_op='UPDATE' then
    if new.season is distinct from old.season and coalesce(new.season,0) > coalesce(old.season,0) then new.prev_season := old.season; new.prev_ap := old.ap;
    else new.prev_season := old.prev_season; new.prev_ap := old.prev_ap; end if;
  end if;
  return new; end $$;

-- 6. NEWS MAIL: the owner adds a row (Table Editor > news), every player gets it in their inbox -----
create table if not exists public.news(id bigserial primary key, title text not null, body text not null, cr int default 0, tk int default 0, created_at timestamptz default now());
alter table public.news enable row level security;
drop policy if exists "news read" on public.news;
create policy "news read" on public.news for select to authenticated using (true);
drop policy if exists "news owner" on public.news;
create policy "news owner" on public.news for insert to authenticated with check (fv_is_owner(auth.uid()));
grant select, insert on public.news to authenticated;
grant usage, select on sequence public.news_id_seq to authenticated;
grant execute on function public.fv_is_owner(uuid) to authenticated;
create or replace function public.news_claim(p_id bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare n news;
begin
  select * into n from news where id=p_id; if not found then return null; end if;
  if exists(select 1 from market_escrow where uid=auth.uid() and u=-p_id) then return null; end if;   -- claimed already
  insert into market_escrow(uid,u) values(auth.uid(),-p_id);
  update wallets set bank_cr=bank_cr+coalesce(n.cr,0), bank_tk=bank_tk+coalesce(n.tk,0) where uid=auth.uid();
  return jsonb_build_object('cr',n.cr,'tk',n.tk);
end $$;

grant execute on function public.market_list(text,int,bigint,boolean,text,bigint), public.market_buy(bigint), public.market_cancel(bigint), public.market_claim(),
  public.friend_req(uuid), public.friend_answer(uuid,boolean), public.friend_remove(uuid),
  public.invite_send(uuid,text,jsonb), public.invite_answer(bigint,boolean,jsonb), public.invite_status(bigint), public.news_claim(bigint) to authenticated;
revoke execute on function public.fv_strip_escrow(uuid,jsonb), public.fv_market_expire() from anon, authenticated;
