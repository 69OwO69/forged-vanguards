-- Forged Vanguards part 4: market with real players only. Real buy offers (coins held by the server). Run AFTER social3.sql. Safe to run again.
create table if not exists public.market_bids(id bigserial primary key, buyer uuid not null, buyer_name text, k text not null, i int not null, sh boolean not null default false,
  cur text not null check (cur in ('cr','tk')), price bigint not null check (price>0), q int not null check (q>0), q0 int not null, created_at timestamptz default now());
create index if not exists mb_item on public.market_bids(k,i,sh,cur,price desc);
alter table public.market_bids enable row level security;
drop policy if exists "mb read" on public.market_bids;
create policy "mb read" on public.market_bids for select to authenticated using (true);
revoke insert, update, delete on public.market_bids from anon, authenticated;
grant select on public.market_bids to authenticated;

create or replace function public.fv_market_expire() returns void language plpgsql security definer set search_path=public as $$
begin
  with x as (delete from market_listings where created_at < now()-interval '3 days' returning *)
  insert into market_deliveries(uid,k,i,item,note) select seller,k,i,item,'expired' from x;
  with x as (delete from market_bids where created_at < now()-interval '3 days' returning *)
  insert into market_deliveries(uid,cr,tk,note) select buyer,case when cur='cr' then price*q else 0 end,case when cur='tk' then price*q else 0 end,'refund' from x;
end $$;

-- take one exact copy out of a player's save
create or replace function public.fv_take_copy(me uuid, p_k text, p_i int, p_u bigint, p_sh boolean) returns jsonb
language plpgsql security definer set search_path=public as $$
declare d jsonb; arr jsonb; keep jsonb := '[]'; el jsonb; cp jsonb;
begin
  if p_k not in ('t','l','w','m') then raise exception 'Bad item'; end if;
  select data into d from saves where user_id=me for update; if d is null then raise exception 'Save not found'; end if;
  arr := d->'xs'->p_k->(p_i::text);
  if arr is null or jsonb_typeof(arr)<>'array' then raise exception 'You don''t own that item'; end if;
  for el in select value from jsonb_array_elements(arr) loop
    if cp is null and (el->>'u')::bigint=p_u then cp := el; else keep := keep || jsonb_build_array(el); end if;
  end loop;
  if cp is null then raise exception 'You don''t own that copy'; end if;
  if (coalesce(cp->>'s','0') not in ('0','false','')) <> coalesce(p_sh,false) then raise exception 'That copy does not match the offer'; end if;
  if jsonb_array_length(keep)=0 then
    d := d #- array['xs',p_k,p_i::text];
    d := jsonb_set(d, array['own',p_k], coalesce((select jsonb_agg(v) from jsonb_array_elements(d->'own'->p_k) v where v<>to_jsonb(p_i)),'[]'));
  else d := jsonb_set(d, array['xs',p_k,p_i::text], keep); end if;
  insert into market_escrow(uid,u) values(me,p_u) on conflict do nothing;
  update saves set data=d where user_id=me;
  return cp;
end $$;

create or replace function public.market_list(p_k text, p_i int, p_u bigint, p_sh boolean, p_cur text, p_price bigint) returns bigint
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); cp jsonb; nid bigint;
begin
  perform fv_market_expire();
  if p_price is null or p_price<1 or p_price>2000000000 or p_cur not in ('cr','tk') then raise exception 'Bad listing'; end if;
  if (select count(*) from market_listings where seller=me)>=20 then raise exception 'You already have 20 sell offers.'; end if;
  cp := fv_take_copy(me,p_k,p_i,p_u,p_sh);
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
  update wallets set cr=cr-case when l.cur='cr' then l.price else 0 end, tk=tk-case when l.cur='tk' then l.price else 0 end, bank_it=bank_it+1 where uid=me;
  delete from market_listings where id=p_id;
  net := floor(l.price*0.8);
  insert into market_deliveries(uid,cr,tk,note) values(l.seller, case when l.cur='cr' then net else 0 end, case when l.cur='tk' then net else 0 end,
    'sold:'||l.k||':'||l.i||':'||l.price||':'||(l.sh::int)||':'||fv_uname(me));
  insert into market_sales(k,i,sh,cur,price,seller_name,buyer_name) values(l.k,l.i,l.sh,l.cur,l.price,l.seller_name,fv_uname(me));
  return jsonb_build_object('k',l.k,'i',l.i,'sh',l.sh,'item',l.item,'price',l.price,'cur',l.cur,'seller',l.seller_name);
end $$;

-- place a buy offer: the coins leave the wallet now and are held here
create or replace function public.market_bid(p_k text, p_i int, p_sh boolean, p_cur text, p_price bigint, p_q int) returns bigint
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); w wallets; tot bigint; nid bigint;
begin
  perform fv_market_expire();
  if p_k not in ('t','l','w','m') or p_cur not in ('cr','tk') or p_price is null or p_price<1 or p_price>2000000000 or p_q is null or p_q<1 or p_q>99 then raise exception 'Bad offer'; end if;
  if (select count(*) from market_bids where buyer=me)>=20 then raise exception 'You already have 20 buy offers.'; end if;
  tot := p_price*p_q;
  select * into w from wallets where uid=me for update;
  if not found or (p_cur='cr' and w.cr<tot) or (p_cur='tk' and w.tk<tot) then raise exception 'Not enough %', case when p_cur='tk' then 'tokens' else 'coins' end; end if;
  update wallets set cr=cr-case when p_cur='cr' then tot else 0 end, tk=tk-case when p_cur='tk' then tot else 0 end where uid=me;
  insert into market_bids(buyer,buyer_name,k,i,sh,cur,price,q,q0) values(me,fv_uname(me),p_k,p_i,coalesce(p_sh,false),p_cur,p_price,p_q,p_q) returning id into nid;
  return nid;
end $$;

-- sell one copy straight into a buy offer
create or replace function public.market_sell_bid(p_id bigint, p_u bigint) returns jsonb
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); b market_bids; cp jsonb; net bigint;
begin
  perform fv_market_expire();
  select * into b from market_bids where id=p_id for update;
  if not found then raise exception 'That buy offer is gone'; end if;
  if b.buyer=me then raise exception 'That is your own offer'; end if;
  cp := fv_take_copy(me,b.k,b.i,p_u,b.sh);
  if b.q<=1 then delete from market_bids where id=p_id; else update market_bids set q=q-1 where id=p_id; end if;
  net := floor(b.price*0.8);
  insert into market_deliveries(uid,cr,tk,note) values(me, case when b.cur='cr' then net else 0 end, case when b.cur='tk' then net else 0 end,
    'sold:'||b.k||':'||b.i||':'||b.price||':'||(b.sh::int)||':'||b.buyer_name);
  insert into market_deliveries(uid,k,i,item,note) values(b.buyer,b.k,b.i,cp,'bought:'||b.cur||':'||b.price||':'||(b.sh::int)||':'||fv_uname(me));
  insert into market_sales(k,i,sh,cur,price,seller_name,buyer_name) values(b.k,b.i,b.sh,b.cur,b.price,fv_uname(me),b.buyer_name);
  return jsonb_build_object('price',b.price,'net',net,'cur',b.cur);
end $$;

create or replace function public.market_bid_cancel(p_id bigint) returns void
language plpgsql security definer set search_path=public as $$
declare b market_bids;
begin
  delete from market_bids where id=p_id and buyer=auth.uid() returning * into b;
  if b.id is null then raise exception 'Offer not found'; end if;
  insert into market_deliveries(uid,cr,tk,note) values(b.buyer,case when b.cur='cr' then b.price*b.q else 0 end,case when b.cur='tk' then b.price*b.q else 0 end,'refund');
end $$;

create index if not exists ms_item on public.market_sales(k,i,sh,cur,at);
revoke execute on function public.fv_take_copy(uuid,text,int,bigint,boolean), public.fv_market_expire() from public, anon, authenticated;
revoke execute on function public.market_bid(text,int,boolean,text,bigint,int), public.market_sell_bid(bigint,bigint), public.market_bid_cancel(bigint) from public, anon;
grant execute on function public.market_bid(text,int,boolean,text,bigint,int), public.market_sell_bid(bigint,bigint), public.market_bid_cancel(bigint) to authenticated;
