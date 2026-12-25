-- Forged Vanguards part 7: ANTI-CHEAT. The server keeps the only real copy of coins, tokens, items, boxes, XP and claimed rewards.
-- The game asks for every change with eco(); whatever a save says about these things is ignored.
-- Run AFTER online3.sql. Safe to run again. (Made by tools/eco-sql.js from supabase/src/anticheat.sql: edit that file, not the finished one.)

create table if not exists public.eco_cfg(id int primary key, data jsonb not null, at timestamptz default now());
alter table public.eco_cfg enable row level security;
revoke all on public.eco_cfg from anon, authenticated;
create table if not exists public.eco_fights(id uuid primary key default gen_random_uuid(), uid uuid not null, kind text not null, m int, d int, started timestamptz not null default now(), done timestamptz, won boolean, kills int not null default 0, lastk timestamptz);
create index if not exists eco_fights_u on public.eco_fights(uid, started desc);
alter table public.eco_fights enable row level security;
revoke all on public.eco_fights from anon, authenticated;
alter table public.battles add column if not exists paid boolean not null default false;

-- everything the player's own game can no longer change
create or replace function public.e_keys() returns text[] language sql immutable as $$
  select array['cr','tk','xs','own','uid','bi','ck','pko','prem','premI','xp','bp','lvc','qs','ms','st','dcAt','dsp','camp','campD','gm','dx','wins','up','cn','tutB','xof','xe'] $$;

-- SMALL HELPERS (d = a player's save) -----------------------------------------------------------------
create or replace function public.e_num(d jsonb, variadic p text[]) returns numeric language sql immutable as $$
  select case when jsonb_typeof(d#>p)='number' then (d#>>p)::numeric when jsonb_typeof(d#>p)='boolean' and (d#>>p)::boolean then 1 else 0 end $$;
create or replace function public.e_set(d jsonb, p text[], v jsonb) returns jsonb language plpgsql immutable as $$
declare o jsonb := case when jsonb_typeof(d)='object' then d else '{}'::jsonb end;
begin
  if array_length(p,1)=1 then return o||jsonb_build_object(p[1],v); end if;
  return o||jsonb_build_object(p[1],e_set(o->p[1],p[2:],v));
end $$;
create or replace function public.e_add(d jsonb, n numeric, variadic p text[]) returns jsonb language sql immutable as $$
  select e_set(d,p,to_jsonb(e_num(d,variadic p)+n)) $$;
create or replace function public.e_has(d jsonb, i int, variadic p text[]) returns boolean language sql immutable as $$
  select coalesce(jsonb_typeof(d#>p)='array' and (d#>p) @> to_jsonb(i),false) $$;
create or replace function public.e_ms() returns numeric language sql stable as $$ select floor(extract(epoch from clock_timestamp())*1000) $$;
-- item facts: [rarity, flags, kit power, upgrade]  flags: 1 can be shiny, 2 free starter item, 4 kit, 8 own shiny skin, 16 drone, 32 retired, 64 secret
create or replace function public.e_it(c jsonb, k text, i int) returns jsonb language sql immutable as $$ select c->'it'->k->i $$;
create or replace function public.e_flag(c jsonb, k text, i int, f int) returns boolean language sql immutable as $$ select coalesce(((c->'it'->k->i->>1)::int & f)>0,false) $$;
create or replace function public.e_tier(c jsonb, k text, i int) returns int language sql immutable as $$ select (c->'it'->k->i->>0)::int $$;
create or replace function public.e_copy(d jsonb, k text, i int, u bigint) returns jsonb language sql immutable as $$
  select x from jsonb_array_elements(case when jsonb_typeof(d->'xs'->k->i::text)='array' then d->'xs'->k->i::text else '[]' end) x where (x->>'u')::numeric=u limit 1 $$;
create or replace function public.e_put(d jsonb, k text, i int, cp jsonb) returns jsonb language plpgsql immutable as $$
declare a jsonb := d->'xs'->k->i::text;
begin
  if not e_has(d,i,'own',k) then
    d := e_set(d,array['own',k],case when jsonb_typeof(d->'own'->k)='array' then d->'own'->k else '[]' end||to_jsonb(i)); a := null;
  end if;
  return e_set(d,array['xs',k,i::text],case when jsonb_typeof(a)='array' then a else '[]' end||jsonb_build_array(cp));
end $$;
create or replace function public.e_give(d jsonb, k text, i int, s boolean, x bigint default 0) returns jsonb language plpgsql immutable as $$
declare u numeric := e_num(d,'uid')+1; cp jsonb := jsonb_build_object('u',u,'x',x);
begin if s then cp := cp||'{"s":1}'; end if; return e_put(e_set(d,'{uid}',to_jsonb(u)),k,i,cp); end $$;
create or replace function public.e_rm(d jsonb, k text, i int, u bigint) returns jsonb language plpgsql immutable as $$
declare a jsonb;
begin
  select coalesce(jsonb_agg(x order by n),'[]') into a from jsonb_array_elements(d->'xs'->k->i::text) with ordinality t(x,n) where (x->>'u')::numeric<>u;
  if jsonb_array_length(a)=0 then
    return e_set(d #- array['xs',k,i::text],array['own',k],(select coalesce(jsonb_agg(v order by n),'[]') from jsonb_array_elements(d->'own'->k) with ordinality t(v,n) where v<>to_jsonb(i)));
  end if;
  return e_set(d,array['xs',k,i::text],a);
end $$;
create or replace function public.e_upd(d jsonb, k text, i int, u bigint, cp jsonb) returns jsonb language sql immutable as $$
  select e_set(d,array['xs',k,i::text],(select jsonb_agg(case when (x->>'u')::numeric=u then cp else x end order by n) from jsonb_array_elements(d->'xs'->k->i::text) with ordinality t(x,n))) $$;

-- counters for quests and milestones
create or replace function public.e_ev(c jsonb, d jsonb, ev text, n numeric) returns jsonb language plpgsql immutable as $$
declare p text; q text; g numeric;
begin
  if not n>0 then return d; end if;
  foreach p in array array['d','w','m'] loop
    if jsonb_typeof(d->'qs'->'pick'->p)<>'array' then continue; end if;
    for q in select jsonb_array_elements_text(d->'qs'->'pick'->p) loop
      if c->'q'->q->>'ev'=ev and e_num(d,'qs','claimed',q)=0 then
        g := (c->'q'->q->>'goal')::numeric; d := e_set(d,array['qs','prog',q],to_jsonb(least(g,e_num(d,'qs','prog',q)+n)));
      end if;
    end loop;
  end loop;
  return d;
end $$;
create or replace function public.e_cnt(c jsonb, d jsonb, ev text, n numeric) returns jsonb language sql immutable as $$
  select case when n>0 then e_ev(c,e_add(d,n,'ms',ev),ev,case when ev='time' then n/60 else n end) else d end $$;
create or replace function public.e_pay(c jsonb, d jsonb, cur text, n numeric) returns jsonb language plpgsql immutable as $$
begin
  if cur not in ('cr','tk') or n is null or n<0 then raise exception 'Bad price'; end if;
  if e_num(d,cur)<n then raise exception 'Not enough %.', case when cur='tk' then 'tokens' else 'coins' end; end if;
  return e_cnt(c,e_add(d,-n,cur),cur,n);
end $$;
create or replace function public.e_lv(c jsonb, xp numeric) returns int language sql immutable as $$
  select greatest(1,count(*)::int) from jsonb_array_elements_text(c->'xpx') with ordinality t(v,n) where n>=2 and v::numeric<=xp $$;
create or replace function public.e_rw(c jsonb, d jsonb, r jsonb) returns jsonb language plpgsql as $$
declare n numeric := (r->>'n')::numeric; j int;
begin
  if r->>'ty' in ('cr','tk') then return e_add(d,n,r->>'ty'); end if;
  if r->>'ty'='bx' then return e_add(d,n,'bi',r->>'i'); end if;
  if r->>'ty'='prem' then return e_set(d,'{prem}',to_jsonb(greatest(e_ms(),e_num(d,'prem'))+n*3600000)); end if;
  if r->>'ty'='kit' then for j in 1..n::int loop d := e_give(d,'m',(c->>'ukit')::int,false); end loop; end if;
  return d;
end $$;
-- XP (levels pay nothing by themselves: the Level Rewards road does)
create or replace function public.e_xp(c jsonb, d jsonb, n numeric) returns jsonb language plpgsql as $$
begin
  return e_add(d,n,'xp');
end $$;
create or replace function public.e_fold(d jsonb, bx jsonb) returns jsonb language plpgsql immutable as $$
declare x jsonb; begin for x in select value from jsonb_array_elements(coalesce(bx,'[]')) loop d := e_add(d,(x->>1)::numeric,'bi',x->>0); end loop; return d; end $$;

-- new quests at every daily, weekly and monthly reset
-- Christmas bosses: up to 3 chances, one comes back every hour (nothing saved yet = all of them)
create or replace function public.e_xch(c jsonb, d jsonb) returns jsonb language plpgsql as $$
declare mx int := coalesce((c->'xb'->>'mx')::int,3); ch int; nx numeric := e_num(d,'xe','nx');
begin
  ch := case when jsonb_typeof(d->'xe'->'ch')='number' then (d->'xe'->>'ch')::int else mx end;
  while ch<mx and nx>0 and e_ms()>=nx loop ch := ch+1; nx := case when ch<mx then nx+3600000 else 0 end; end loop;
  if ch>=mx then nx := 0; elsif nx=0 then nx := e_ms()+3600000; end if;
  return e_set(e_set(d,'{xe,ch}',to_jsonb(ch)),'{xe,nx}',to_jsonb(nx));
end $$;
-- battle pass: c.bpq[t] = XP for tier t (what player levels cost from level 20 on)
create or replace function public.e_bpt(c jsonb, g jsonb) returns int language sql immutable as $$
  select greatest(1,count(*)::int) from jsonb_array_elements_text(c->'bpq') v where v::numeric<=e_num(g,'x') $$;
-- a pass from before 3.33 (400 XP a tier): same tier, same part of the way
create or replace function public.e_bpv(c jsonb, g jsonb) returns jsonb language sql immutable as $$
  select case when e_num(g,'v')>0 then g else g||jsonb_build_object('v',2,'x',(select case when t>=(c->>'bpt')::int then (c->'bpq'->>-1)::numeric
    else round((c->'bpq'->>(t-1))::numeric+mod(e_num(g,'x'),(c->>'bpx')::numeric)/(c->>'bpx')::numeric*((c->'bpq'->>t)::numeric-(c->'bpq'->>(t-1))::numeric)) end
    from (select least((c->>'bpt')::int,floor(e_num(g,'x')/(c->>'bpx')::numeric)::int+1) t) q)) end $$;
create or replace function public.e_sync(c jsonb, d jsonb) returns jsonb language plpgsql as $$
declare p text; k int; day int := floor(e_ms()/86400000)::int; ids jsonb; q text; g jsonb; wk int; mx int := (c->>'gmx')::int; ch int; nx numeric; sn int;
begin
  foreach p in array array['d','w','m'] loop
    k := case p when 'd' then day when 'w' then (day+3)/7 else (extract(year from now() at time zone 'utc')*12+extract(month from now() at time zone 'utc')-1)::int end;
    if d->'qs'->'rs'->p is distinct from to_jsonb(k) then
      for q in select jsonb_array_elements_text(case when jsonb_typeof(d->'qs'->'pick'->p)='array' then d->'qs'->'pick'->p else '[]' end) loop d := d #- array['qs','prog',q] #- array['qs','claimed',q]; end loop;
      d := e_set(d #- array['qs','claimed','bonus_'||p],array['qs','rs',p],to_jsonb(k)); d := e_set(d,array['qs','pick',p],'[]');
    end if;
    select coalesce(jsonb_agg(x),'[]') into ids from jsonb_array_elements_text(case when jsonb_typeof(d->'qs'->'pick'->p)='array' then d->'qs'->'pick'->p else '[]' end) x where c->'q'->x->>'p'=p;
    -- three quests of three different kinds that fit the player's level (c.q: lo / hi)
    k := e_lv(c,e_num(d,'xp'));
    while jsonb_array_length(ids)<3 loop
      select x.key into q from jsonb_each(c->'q') x where x.value->>'p'=p and k between coalesce((x.value->>'lo')::int,1) and coalesce((x.value->>'hi')::int,9999)
        and not exists(select 1 from jsonb_array_elements_text(ids) y where c->'q'->y->>'ev'=x.value->>'ev') order by random() limit 1;
      exit when q is null; ids := ids||to_jsonb(q);
    end loop;
    if ids is distinct from d->'qs'->'pick'->p then d := e_set(d,array['qs','pick',p],ids); end if;
  end loop;
  foreach p in array array['prog','claimed','inf'] loop if jsonb_typeof(d->'qs'->p) is distinct from 'object' then d := e_set(d,array['qs',p],'{}'); end if; end loop;
  -- battle pass: a new season every 30 days. Rewards that were not collected are handed over first
  if c ? 'bps0' then
    sn := greatest(1,floor((e_ms()-(c->>'bps0')::numeric)/(c->>'bpl')::numeric)::int+1);
    if jsonb_typeof(d->'bp') is distinct from 'object' then d := e_set(d,'{bp}','{"x":0,"paid":0,"cf":{},"cp":{}}'); end if;
    if e_num(d,'bp','v')=0 then d := e_set(d,'{bp}',e_bpv(c,d->'bp')); end if;
    if e_num(d,'bp','s')=0 then d := e_set(d,'{bp,s}',to_jsonb(sn));
    elsif e_num(d,'bp','s')<>sn then
      g := d->'bp'; for ch in 1..e_bpt(c,g) loop
        if e_num(g,'cf',ch::text)=0 then d := e_rw(c,d,c->'bpf'->ch); end if;
        if e_num(g,'paid')>0 and e_num(g,'cp',ch::text)=0 then d := e_rw(c,d,c->'bpp'->ch); end if; end loop;
      d := e_set(d,'{bp}',jsonb_build_object('x',0,'paid',0,'cf','{}'::jsonb,'cp','{}'::jsonb,'s',sn,'v',2));
    end if;
  end if;
  -- God Mode Reborn: weekly kills, one chance back every hour
  wk := fv_season(); g := case when jsonb_typeof(d->'gm')='object' then d->'gm' else jsonb_build_object('ch',mx,'nx',0) end;
  if e_num(g,'wk')<>wk then g := g||jsonb_build_object('wk',wk,'k',0,'pd',0); end if;
  ch := e_num(g,'ch')::int; nx := e_num(g,'nx');
  while ch<mx and nx>0 and e_ms()>=nx loop ch := ch+1; nx := case when ch<mx then nx+3600000 else 0 end; end loop;
  if ch>=mx then nx := 0; elsif nx=0 then nx := e_ms()+3600000; end if;
  if d->'xe' ? 'ch' then d := e_xch(c,d); end if;
  return e_set(d,'{gm}',g||jsonb_build_object('ch',ch,'nx',nx));
end $$;

-- one random item out of a box's pool for a rarity (nearest rarity if that one is empty)
create or replace function public.e_roll(pool jsonb, t int) returns jsonb language plpgsql as $$
declare j int; x int; a jsonb;
begin
  for j in 0..5 loop foreach x in array case when j=0 then array[t] else array[t-j,t+j] end loop
    if x<0 or x>5 or (x=5 and j>0) then continue; end if;
    a := pool->x; if jsonb_array_length(a)>0 then return (a->floor(random()*jsonb_array_length(a))::int)||to_jsonb(x); end if;
  end loop; end loop;
  raise exception 'Empty box';
end $$;
create or replace function public.e_wpick(w jsonb) returns int language plpgsql as $$
declare tot numeric; r numeric; t int := 0; n int := jsonb_array_length(w);
begin
  select sum(v::numeric) into tot from jsonb_array_elements_text(w) v; r := random()*tot;
  while t<n-1 and r>=(w->>t)::numeric loop r := r-(w->>t)::numeric; t := t+1; end loop; return t;
end $$;

-- today's shop: the same sum as in the game (dailyPicks), so everybody sees the same 5 items
create or replace function public.e_mul(a bigint, b bigint) returns bigint language sql immutable as $$
  select ((a*(b&65535))+(((a*(b>>16))&65535)<<16))&4294967295 $$;
create or replace function public.e_daily(c jsonb, day bigint, want int) returns jsonb language plpgsql immutable as $$
declare a bigint := (e_mul(day,2654435761)+12345)&4294967295; t bigint; tr int; pool jsonb; r numeric;
begin
  for tr in reverse 4..0 loop
    select jsonb_agg(jsonb_build_array(k,n-1) order by o,n) into pool from (values('t',1),('l',2),('w',3),('m',4)) z(k,o), jsonb_array_elements(c->'it'->k) with ordinality y(x,n)
      where jsonb_typeof(x)='array' and (x->>0)::int=tr and ((x->>1)::int&32)=0;
    if pool is null then continue; end if;
    a := (a+1831565813)&4294967295; t := a;
    t := e_mul(t#(t>>15),t|1); t := t#((t+e_mul(t#(t>>7),t|61))&4294967295); t := t#(t>>14);
    r := t/4294967296.0;
    if tr=want then return (pool->floor(r*jsonb_array_length(pool))::int)||jsonb_build_array((c->'dpr'->>(4-tr))::int,(c->'dtk'->>(4-tr))::int); end if;
  end loop;
  return null;
end $$;

-- what one item is worth as upgrade power
create or replace function public.e_level(c jsonb, r int, x numeric) returns int language sql immutable as $$
  select greatest(1,count(*)::int) from jsonb_array_elements_text(c->'cum'->r) v where v::numeric<=x $$;
create or replace function public.e_power(c jsonb, k text, i int, cp jsonb) returns numeric language plpgsql immutable as $$
declare it jsonb := e_it(c,k,i); r int := (it->>0)::int; x numeric := e_num(cp,'x'); b numeric; cap int := jsonb_array_length(c->'cum'->r);
begin
  if e_flag(c,k,i,4) then b := round((it->>2)::numeric*(1+(it->>3)::numeric*(e_level(c,r,x)-1)/(cap-1))); else b := (c->'fusep'->>r)::numeric; end if;
  return round((b+round(0.3*x))*case when e_num(cp,'s')>0 then 1.4 else 1 end);
end $$;

-- pay for a finished battle: the same rules as the results screen
create or replace function public.e_battle(c jsonb, d jsonb, arena boolean, won boolean, sur boolean, cr numeric, xp numeric, dmg numeric, secs numeric) returns jsonb language plpgsql as $$
declare pm int := case when e_num(d,'prem')>e_ms() then 2 else 1 end;
begin
  d := e_add(d,cr*pm,'cr'); d := e_set(d,'{bp,x}',to_jsonb(least((c->'bpq'->>-1)::numeric,e_num(d,'bp','x')+case when sur then 0 else least((c->>'bpw')::numeric,greatest(0,xp)) end)));
  if won and not arena then d := e_cnt(c,d,'camp',1); end if;
  d := e_cnt(c,d,'time',least(3600,greatest(0,secs)));
  dmg := round(least(greatest(coalesce(dmg,0),0),300*greatest(5,secs),100000)); d := e_ev(c,e_add(d,dmg,'st','dmg'),'dmg',dmg);
  if won then d := e_add(e_add(d,1,'st','w'),1,'wins'); d := e_ev(c,d,'win',1); if arena then d := e_ev(c,d,'arena',1); end if; else d := e_add(d,1,'st','l'); end if;
  return e_xp(c,d,xp*pm);
end $$;

-- THE ONE DOOR: every change to coins, tokens, items and rewards ----------------------------------------
create or replace function public.e_diff(a jsonb, b jsonb) returns jsonb language plpgsql immutable as $$
declare k text; kk text; o jsonb := '{}'; x jsonb;
begin
  foreach k in array e_keys() loop
    if a->k is not distinct from b->k then continue; end if;
    if k<>'xs' then o := o||jsonb_build_object(k,b->k); continue; end if;
    foreach kk in array array['t','l','w','m'] loop
      if a->'xs'->kk is not distinct from b->'xs'->kk then continue; end if;
      select jsonb_object_agg(i,b->'xs'->kk->i) into x from (select jsonb_object_keys(coalesce(a->'xs'->kk,'{}')) i union select jsonb_object_keys(coalesce(b->'xs'->kk,'{}'))) z where a->'xs'->kk->i is distinct from b->'xs'->kk->i;
      o := e_set(o,array['xs',kk],x);
    end loop;
  end loop;
  return o;
end $$;

create or replace function public.eco(p_op text, p jsonb default '{}') returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); c jsonb; a jsonb; d jsonb; o jsonb := '{}'; x jsonb; y jsonb; b jsonb; s text; n numeric; g numeric; m numeric; i int; j int; r int; t int; k text; sh boolean; u bigint; f eco_fights; first boolean; won boolean; cnt int; lft int; goal int; secs numeric;
begin
  if me is null then raise exception 'not signed in'; end if;
  if fv_is_owner(me) then return '{"owner":true}'; end if;
  if exists(select 1 from sanctions where uid=me and ban_until>now()) then raise exception 'You are banned'; end if;
  select data into c from eco_cfg where id=1; if c is null then raise exception 'Server is updating, try again soon'; end if;
  select data into a from saves where user_id=me for update; if a is null then return '{"nosave":true}'; end if;
  d := e_sync(c,a);

  case p_op
  when 'sync' then null;

  -- shop ------------------------------------------------------------------
  when 'box_buy' then b := c->'box'->(p->>'i')::int; if b is null then raise exception 'Not for sale'; end if;
    d := e_pay(c,d,case when e_num(b,'t')>0 then 'tk' else 'cr' end,(b->>'p')::numeric); d := e_add(d,1,'bi',(p->>'i')::int::text);
  when 'box_open' then i := (p->>'i')::int; b := c->'box'->i; if b is null or e_num(d,'bi',i::text)<1 then raise exception 'You don''t have that box'; end if;
    d := e_add(d,-1,'bi',i::text); d := e_cnt(c,d,'box',case when (b->>'k')::int>20 then 10 else 1 end); x := '[]';
    if i=0 and coalesce((p->>'tut')::boolean,false) and e_num(d,'tutB')=0 and e_num(d,'tutDone')=0 then
      d := e_xp(c,e_set(d,'{tutB}','1'),75);   -- the tutorial box: enough XP for level 2, so the first skill can be learned
      for y in select value from jsonb_array_elements(c->'tut') loop d := e_give(d,y->>0,(y->>1)::int,false); x := x||jsonb_build_array(jsonb_build_object('k',y->>0,'i',(y->>1)::int,'t',e_tier(c,y->>0,(y->>1)::int),'s',0)); end loop;
    else for j in 1..(b->>'k')::int loop
      y := e_roll(c->'pool'->(b->>'f')::int,e_wpick(b->'w')); sh := e_flag(c,y->>0,(y->>1)::int,1) and random()<(c->>'shp')::numeric;
      d := e_give(d,y->>0,(y->>1)::int,sh); x := x||jsonb_build_array(jsonb_build_object('k',y->>0,'i',(y->>1)::int,'t',(y->>2)::int,'s',sh::int)); end loop; end if;
    o := jsonb_build_object('got',x);
  when 'boost' then b := c->'boost'->(p->>'i')::int; d := e_add(e_pay(c,d,'tk',(b->>'p')::numeric),(b->>'sm')::numeric,'cr');
  when 'prem' then b := c->'prem'->(p->>'i')::int; if e_num(d,'prem')>e_ms() then raise exception 'Premium is already active'; end if;
    d := e_pay(c,d,'tk',(b->>'p')::numeric); d := e_set(e_set(d,'{premI}',b->'i'),'{prem}',to_jsonb(e_ms()+(b->>'h')::numeric*3600000));
  when 'offer' then if e_ms()>=(c->>'xoe')::numeric then raise exception 'This offer has ended'; end if;
    select value into b from jsonb_array_elements(c->'xof') where value->>'id'=p->>'id'; if b is null or e_num(b,'t')<=0 then raise exception 'Not for sale'; end if;
    if jsonb_typeof(d->'xof')='array' and d->'xof' ? (b->>'id') then raise exception 'You already have this offer'; end if;
    d := e_add(e_pay(c,d,'tk',e_num(b,'t')),e_num(b,'cr'),'cr'); d := e_add(d,(b->'bx'->>1)::numeric,'bi',b->'bx'->>0);
    if e_num(b,'ss')>0 then d := e_add(d,e_num(b,'ss'),'ck','ss'); end if;
    if e_num(b,'h')>0 then d := e_set(d,'{prem}',to_jsonb(greatest(e_ms(),e_num(d,'prem'))+e_num(b,'h')*3600000)); end if;
    d := e_set(d,'{xof}',case when jsonb_typeof(d->'xof')='array' then d->'xof' else '[]' end||to_jsonb(b->>'id'));
  when 'week' then n := floor((floor(e_ms()/86400000)+3)/7); if (p->>'w')::numeric is distinct from n then raise exception 'This offer has ended'; end if;
    b := c->'wko'->(c->'wkr'->>(n::int%jsonb_array_length(c->'wkr')))::int; if b is null then raise exception 'Not for sale'; end if;
    if jsonb_typeof(d->'xof')='array' and d->'xof' ? ('w'||n) then raise exception 'You already have this offer'; end if;
    d := e_add(e_pay(c,d,'tk',e_num(b,'t')),e_num(b,'cr'),'cr'); d := e_fold(d,b->'bx');
    for y in select value from jsonb_array_elements(coalesce(b->'it','[]')) loop d := e_give(d,y->>0,(y->>1)::int,coalesce(y->>2,'0')='1'); end loop;
    for j in 1..e_num(b,'kt')::int loop d := e_give(d,'m',(c->>'ukit')::int,false); end loop;
    if e_num(b,'ss')>0 then d := e_add(d,e_num(b,'ss'),'ck','ss'); end if;
    if e_num(b,'h')>0 then d := e_set(e_set(d,'{premI}',b->'pi'),'{prem}',to_jsonb(greatest(e_ms(),e_num(d,'prem'))+e_num(b,'h')*3600000)); end if;
    d := e_set(d,'{xof}',case when jsonb_typeof(d->'xof')='array' then d->'xof' else '[]' end||to_jsonb('w'||n));
  when 'ckit' then b := c->'ckit'->(p->>'id'); if b is null or not b ? 'n' then raise exception 'Not for sale'; end if; d := e_add(e_pay(c,d,b->>'c',(b->>'n')::numeric),1,'ck',p->>'id');
  when 'fkit' then i := (p->>'i')::int; n := (c->'fkit'->>i::text)::numeric; if n is null then raise exception 'Not for sale'; end if;
    sh := random()<(c->>'shp')::numeric; d := e_give(e_pay(c,d,'tk',n),'m',i,sh); o := jsonb_build_object('s',sh::int);
  when 'perk' then n := (c->'perk'->>(p->>'k'))::numeric; if n is null then raise exception 'Not for sale'; end if;
    d := e_set(e_pay(c,d,'tk',n),'{pko}',case when jsonb_typeof(d->'pko')='array' then d->'pko' else '[]' end||to_jsonb(p->>'k'));
  when 'daily' then t := (p->>'t')::int; n := floor(e_ms()/86400000); if e_num(d,'dsp','d')<>n then d := e_set(d,'{dsp}',jsonb_build_object('d',n,'b','[]'::jsonb)); end if;
    if e_has(d,t,'dsp','b') then raise exception 'Sold out'; end if; y := e_daily(c,n::bigint,t); if y is null then raise exception 'Not for sale'; end if;
    d := e_pay(c,d,case when (y->>3)::int=1 then 'tk' else 'cr' end,(y->>2)::numeric);
    sh := (e_flag(c,y->>0,(y->>1)::int,1) or (e_flag(c,y->>0,(y->>1)::int,4) and not e_flag(c,y->>0,(y->>1)::int,32))) and random()<(c->>'shp')::numeric;
    d := e_set(e_give(d,y->>0,(y->>1)::int,sh),'{dsp,b}',(d->'dsp'->'b')||to_jsonb(t)); o := jsonb_build_object('k',y->>0,'i',(y->>1)::int,'s',sh::int);

  -- daily card: the whole run is decided here, the taps only show it
  when 'card' then if e_ms()-e_num(d,'dcAt')<(c->>'dccd')::numeric-2000 then raise exception 'Your card is not ready yet'; end if;
    goal := (c->'dcspl'->e_wpick((select jsonb_agg(v->1 order by q) from jsonb_array_elements(c->'dcspl') with ordinality z(v,q)))->>0)::int;
    t := 0; cnt := 1; lft := 3; sh := false;
    loop y := '0'; if cnt<goal and (lft<=1 or random()<.5) then cnt := cnt*2; y := '1'; end if;
      if not sh and random()<(c->>'dcshy')::numeric then sh := true; y := '1'; lft := 3; continue; end if;
      if y='1' then lft := 3; else lft := lft-1; end if;
      if t<4 and random()<(c->'dcch'->>t)::numeric then t := t+1; lft := 3; continue; end if;
      exit when lft<=0 or (t>=4 and cnt>=8 and sh); end loop;
    x := '[]'; select jsonb_agg(v) into y from jsonb_array_elements(c->'pool'->0->t) v where not sh or e_flag(c,v->>0,(v->>1)::int,1);
    for j in 1..cnt loop b := y->floor(random()*jsonb_array_length(y))::int; d := e_give(d,b->>0,(b->>1)::int,sh); x := x||jsonb_build_array(jsonb_build_object('k',b->>0,'i',(b->>1)::int,'s',sh::int)); end loop;
    d := e_set(d,'{dcAt}',to_jsonb(e_ms())); o := jsonb_build_object('t',t,'n',cnt,'s',sh::int,'got',x);

  -- upgrade, evolve, paint ---------------------------------------------------
  when 'upgrade' then k := p->>'k'; i := (p->>'i')::int; u := (p->>'u')::bigint; x := e_copy(d,k,i,u); if x is null then raise exception 'You don''t have that item'; end if;
    r := e_tier(c,k,i); m := (c->'cum'->r->>-1)::numeric; g := 0; if jsonb_array_length(coalesce(p->'ix','[]'))>2000 then raise exception 'Too many items'; end if;
    for b in select value from jsonb_array_elements(coalesce(p->'ix','[]')) loop
      s := b->>0; j := (b->>1)::int; y := e_copy(d,s,j,(b->>2)::bigint); if y is null or (s=k and (b->>2)::bigint=u) then raise exception 'You don''t have that item'; end if;
      if e_flag(c,s,j,2) and jsonb_array_length(d->'xs'->s->j::text)=1 and not (coalesce((p->>'tut')::boolean,false) and s='t' and j=11 and k='t' and i=23) then continue; end if;
      g := g+e_power(c,s,j,y); d := e_rm(d,s,j,(b->>2)::bigint);
    end loop;
    n := e_num(x,'x');
    if g>0 then
      d := e_add(d,-ceil(least(m-n,g)*(c->>'fzcost')::numeric),'cr'); if e_num(d,'cr')<0 then raise exception 'Not enough coins.'; end if;
      x := x||jsonb_build_object('x',least(m,n+g)); d := e_upd(d,k,i,u,x); d := e_cnt(c,d,'lv',e_level(c,r,least(m,n+g))-e_level(c,r,n));
    end if;
    s := p->>'pk'; if s is not null and k<>'m' and e_num(d,'ck',s)>0 and not x ? 'kit' and c->'ckit' ? s and not c->'ckit'->s ? 'rm' and not c->'ckit'->s ? 'star' and not (e_num(x,'s')>0 and e_flag(c,k,i,8)) then
      d := e_add(e_upd(d,k,i,u,x||jsonb_build_object('kit',s)),-1,'ck',s); end if;
  when 'evolve' then k := p->>'k'; i := (p->>'i')::int; u := (p->>'u')::bigint; x := e_copy(d,k,i,u); j := (c->'evo'->>(k||':'||i))::int; r := e_tier(c,k,i);
    if x is null or j is null or e_num(x,'x')<(c->'cum'->r->>-1)::numeric then raise exception 'This item can''t evolve yet'; end if;
    if jsonb_array_length(p->'us')<>(case when r>=4 then 5 else r+2 end) then raise exception 'Wrong number of items'; end if;
    d := e_rm(d,k,i,u); t := least(3,r);
    for b in select value from jsonb_array_elements(p->'us') loop s := b->>0; cnt := (b->>1)::int;
      if e_copy(d,s,cnt,(b->>2)::bigint) is null or e_tier(c,s,cnt)<>t or e_flag(c,s,cnt,4) then raise exception 'That item can''t be used'; end if; d := e_rm(d,s,cnt,(b->>2)::bigint); end loop;
    sh := e_num(x,'s')>0 or (e_flag(c,k,j,1) and random()<(c->>'shp')::numeric); d := e_give(d,k,j,sh);
    if x->>'kit'='wc' then u := e_num(d,'uid')::bigint; d := e_upd(d,k,j,u,e_copy(d,k,j,u)||'{"kit":"wc"}'); end if;
    if x ? 'tr' then u := e_num(d,'uid')::bigint; d := e_upd(d,k,j,u,e_copy(d,k,j,u)||jsonb_build_object('tr',x->'tr')); end if;   -- the trait moves on to the evolved item
    o := jsonb_build_object('i',j,'u',e_num(d,'uid'),'s',sh::int);
  -- traits: tr = the trait an item has, tn = a rolled one that waits for "keep old" or "take new"
  when 'trait' then k := p->>'k'; i := (p->>'i')::int; u := (p->>'u')::bigint; x := e_copy(d,k,i,u); s := coalesce(p->>'a','roll'); if x is null then raise exception 'You don''t have that item'; end if;
    if s='take' then if not x ? 'tn' then raise exception 'Nothing to take'; end if; x := (x-'tn')||jsonb_build_object('tr',x->'tn');
    elsif s='keep' then x := x-'tn';
    else
      b := case when k='t' then c->'trt'->'t' when k='w' and e_flag(c,k,i,16) then c->'trt'->'d' when k='w' then c->'trt'->'g' end;
      if b is null or e_flag(c,k,i,128) then raise exception 'This item can''t have a trait'; end if;
      d := e_pay(c,d,'tk',(c->'trt'->>'p')::numeric); n := random()*100; m := (c->'trt'->'o'->>2)::numeric; g := m+(c->'trt'->'o'->>1)::numeric;
      s := (b->>(floor(random()*jsonb_array_length(b))::int))||':'||(case when n<m then 2 when n<g then 1 else 0 end);
      x := x||jsonb_build_object(case when x ? 'tr' then 'tn' else 'tr' end,s); o := jsonb_build_object('r',s);
    end if; d := e_upd(d,k,i,u,x);
  when 'paint' then k := p->>'k'; i := (p->>'i')::int; u := (p->>'u')::bigint; s := p->>'id'; x := e_copy(d,k,i,u); b := c->'ckit'->s;
    if x->>'kit'='wc' and not b ? 'star' then raise exception 'Champion Gold can''t be changed'; end if;
    if x ? 'kit' and x->>'kit'<>'wc' and not c->'ckit' ? (x->>'kit') then x := x-'kit'; end if;   -- a paint that is not in the game any more
    if x is null or b is null or k='m' or e_num(d,'ck',s)<1 then raise exception 'You don''t have that kit'; end if;
    if b ? 'star' then if e_num(x,'s')>0 or not e_flag(c,k,i,1) then raise exception 'This item can''t be shiny'; end if; if e_num(b,'use')>0 then d := e_pay(c,d,'cr',e_num(b,'use')); end if; x := x||'{"s":1}';
    elsif e_num(x,'s')>0 and e_flag(c,k,i,8) then raise exception 'This shiny can''t be painted';
    elsif b ? 'rm' then if x ? 'kit' then x := x-'kit'; elsif e_num(x,'bare')=0 and e_level(c,e_tier(c,k,i),e_num(x,'x'))>1 then x := x||'{"bare":1}'; else raise exception 'Nothing to remove'; end if;
    else if x ? 'kit' then raise exception 'Already painted'; end if; x := x||jsonb_build_object('kit',s); end if;
    d := e_add(e_upd(d,k,i,u,x),-1,'ck',s);
  when 'use_kit' then i := (p->>'i')::int; u := (p->>'u')::bigint; if e_copy(d,'m',i,u) is not null then d := e_rm(d,'m',i,u); end if;

  -- quests, milestones, level road, battle pass --------------------------------
  when 'quest' then
    for s in select jsonb_array_elements_text(d->'qs'->'pick'->x2) from unnest(case when p ? 'p' then array[p->>'p'] else array['d','w','m'] end) x2 loop
      if p ? 'id' and p->>'id'<>s then continue; end if;
      if e_num(d,'qs','claimed',s)=0 and e_num(d,'qs','prog',s)>=(c->'q'->s->>'goal')::numeric then
        d := e_set(d,array['qs','claimed',s],'1'); d := e_add(e_add(d,(c->'q'->s->>'cr')::numeric,'cr'),(c->'q'->s->>'tk')::numeric,'tk'); d := e_cnt(c,d,'q',1); end if;
    end loop;
    s := p->>'p'; if s is not null and e_num(d,'qs','claimed','bonus_'||s)=0 and not exists(select 1 from jsonb_array_elements_text(d->'qs'->'pick'->s) q where e_num(d,'qs','prog',q)<(c->'q'->q->>'goal')::numeric) then
      d := e_set(d,array['qs','claimed','bonus_'||s],'1'); d := e_add(e_add(d,(c->'bonus'->s->>'cr')::numeric,'cr'),(c->'bonus'->s->>'tk')::numeric,'tk'); end if;
  when 'inf' then if p ? 'id' and not c->'inf' ? (p->>'id') then raise exception 'Unknown milestone'; end if; cnt := 0;
    for s in select jsonb_object_keys(c->'inf') loop if p ? 'id' and s<>p->>'id' then continue; end if;
      t := e_num(d,'qs','inf',s)::int; r := t; g := 0; m := 0;
      n := case s when 'dmg' then e_num(d,'st','dmg') when 'win' then e_num(d,'wins') when 'time' then e_num(d,'ms','time')/60 when 'sm' then e_num(d,'ms','cr') when 'qc' then e_num(d,'ms','q') else e_num(d,'ms',s) end;
      loop exit when c->'inf'->s->t is null or n<(c->'inf'->s->>t)::numeric;
        g := g+coalesce((c->'infr'->t->>0)::numeric,0); m := m+coalesce((c->'infr'->t->>1)::numeric,0);
        if c->'infr'->t->>2 is not null then d := e_add(d,1,'bi',c->'infr'->t->>2); end if; t := t+1; cnt := cnt+1; exit when p ? 'id';
      end loop;
      if t>r then d := e_add(e_add(e_set(d,array['qs','inf',s],to_jsonb(t)),g,'cr'),m,'tk'); end if;
    end loop;
    if cnt=0 then raise exception 'Not reached yet'; end if; o := jsonb_build_object('n',cnt);
  -- achievements: a mission beaten on Easy / Hard / Insane ("5:0"), or everything that is ready
  when 'ach' then y := case when jsonb_typeof(d#>'{qs,ach}')='object' then d#>'{qs,ach}' else '{}'::jsonb end; cnt := 0; n := 0; g := 0;
    for s,b in select key,value from jsonb_each(c->'mis') loop if b ? 'go' or (p ? 'id' and s<>split_part(p->>'id',':',1)) then continue; end if;
      m := greatest(e_num(d,'campD',s),case when e_has(d,s::int,'camp') then 1 else 0 end);
      for j in 0..2 loop k := s||':'||j; if j>=m or y ? k or (p ? 'id' and k<>p->>'id') then continue; end if;
        x := c->'ach'->(case when b ? 'bo' then 1 else 0 end)->j; y := y||jsonb_build_object(k,1); n := n+(x->>0)::numeric; g := g+(x->>1)::numeric; cnt := cnt+1; end loop;
    end loop;
    -- general ("g:win:0") and secret ("s:walk") achievements
    for s,b in select key,value from jsonb_each(c->'gach'->'l') loop
      m := case s when 'dmg' then e_num(d,'st','dmg') when 'win' then e_num(d,'wins') when 'lvl' then e_lv(c,e_num(d,'xp')) when 'time' then e_num(d,'ms','time')/60 when 'sm' then e_num(d,'ms','cr') when 'qc' then e_num(d,'ms','q') else e_num(d,'ms',s) end;
      for j in 0..2 loop k := 'g:'||s||':'||j; if m<(b->>j)::numeric or y ? k or (p ? 'id' and k<>p->>'id') then continue; end if;
        x := c->'gach'->'r'->j; y := y||jsonb_build_object(k,1); n := n+(x->>0)::numeric; g := g+(x->>1)::numeric; cnt := cnt+1; end loop;
    end loop;
    -- the secret quest: five steps (gach.sx), each reward once; the last one also gives one of each box
    for i in 1..5 loop k := case when i=1 then 's:walk' else 's:'||i end; x := c->'gach'->'sx'->(i-1);
      if x is null or e_num(d,'qs','sec')<i or y ? k or (p ? 'id' and k<>p->>'id') then continue; end if;
      y := y||jsonb_build_object(k,1); n := n+(x->>'cr')::numeric; g := g+(x->>'tk')::numeric; cnt := cnt+1;
      for b in select value from jsonb_array_elements(coalesce(x->'bx','[]')) loop d := e_add(d,(b->>1)::numeric,'bi',b->>0); end loop; end loop;
    if cnt=0 then raise exception 'Nothing to claim'; end if; d := e_add(e_add(e_set(d,'{qs,ach}',y),n,'cr'),g,'tk'); o := jsonb_build_object('n',cnt);
  -- the secret quest: one step after the other, and only on a planet that is open
  when 'egg' then i := coalesce((p->>'n')::int,1); m := e_num(d,'qs','sec');
    if i>m then x := c->'gach'->'sx'->(i-1);
      if i<>m+1 or i>5 or x is null or ((x->>'q')::int>0 and not e_has(d,(x->>'q')::int,'camp')) then raise exception 'Not yet.'; end if;
      d := e_set(d,'{qs,sec}',to_jsonb(i)); end if;
  when 'road' then r := least(100,e_lv(c,e_num(d,'xp'))); cnt := 0;
    for j in coalesce((p->>'l')::int,1)..coalesce((p->>'l')::int,r) loop if j between 1 and r and e_num(d,'lvc',j::text)=0 then d := e_rw(c,e_set(d,array['lvc',j::text],'1'),c->'lvrw'->j); cnt := cnt+1; end if; end loop;
    o := jsonb_build_object('n',cnt);
  when 'pass' then t := (p->>'t')::int; s := case when coalesce((p->>'paid')::boolean,false) then 'cp' else 'cf' end;
    if t<1 or t>e_bpt(c,d->'bp') or e_num(d,'bp',s,t::text)>0 or (s='cp' and e_num(d,'bp','paid')=0) then raise exception 'You can''t claim that'; end if;
    d := e_rw(c,e_set(d,array['bp',s,t::text],'1'),c->(case when s='cp' then 'bpp' else 'bpf' end)->t);
  when 'pass_all' then t := e_bpt(c,d->'bp'); cnt := 0;
    for j in 1..t loop foreach s in array case when e_num(d,'bp','paid')>0 then array['cf','cp'] else array['cf'] end loop
      if e_num(d,'bp',s,j::text)=0 then d := e_rw(c,e_set(d,array['bp',s,j::text],'1'),c->(case when s='cp' then 'bpp' else 'bpf' end)->j); cnt := cnt+1; end if; end loop; end loop;
    o := jsonb_build_object('n',cnt);
  when 'pass_buy' then raise exception 'Coming soon';

  -- drone expedition -------------------------------------------------------------
  when 'dx_send' then if jsonb_typeof(d->'dx'->'pt')='object' then raise exception 'Your drones are already out'; end if;
    t := (p->>'d')::int; b := c->'dx'->'dif'->t; cnt := jsonb_array_length(p->'us'); if b is null or cnt<1 or cnt>5 then raise exception 'Pick your drones'; end if; x := '[]';
    for y in select distinct on (value->>1) value from jsonb_array_elements(p->'us') loop i := (y->>0)::int; u := (y->>1)::bigint; a := a; 
      if e_copy(d,'w',i,u) is null or not e_flag(c,'w',i,16) or e_num(d,'dx','dm',u::text)>e_ms() then raise exception 'That drone can''t go'; end if;
      x := x||jsonb_build_array(jsonb_build_object('u',u,'i',i,'s',e_num(e_copy(d,'w',i,u),'s'),'lv',e_level(c,e_tier(c,'w',i),e_num(e_copy(d,'w',i,u),'x')),'ok',random()*100<least(99,(c->'dx'->'ch'->t->>i::text)::numeric))); end loop;
    d := e_set(d,'{dx,pt}',jsonb_build_object('t0',e_ms(),'t1',e_ms()+(b->>'h')::numeric*3600000,'d',t,'dr',x));
  when 'dx_end' then x := d->'dx'->'pt'; if jsonb_typeof(x)<>'object' then raise exception 'No drones are out'; end if; y := '[]'; cnt := 0; lft := 0;
    if (x->>'t1')::numeric>e_ms()+1500 and not coalesce((p->>'cancel')::boolean,false) then raise exception 'They are not back yet'; end if;
    won := (x->>'t1')::numeric<=e_ms()+1500; t := (x->>'d')::int; b := c->'dx'->'rw'->t;
    for a in select value from jsonb_array_elements(x->'dr') loop
      d := e_set(d,array['dx','dm',a->>'u'],to_jsonb(e_ms()+86400000)); if not won or not (a->>'ok')::boolean then continue; end if; cnt := cnt+1;
      i := e_wpick((select jsonb_agg(v->'p' order by q) from jsonb_array_elements(b) with ordinality z(v,q)));
      if b->i->>'k'='bx' then if lft>=2 then i := jsonb_array_length(b)-1; else lft := lft+1; end if; end if;
      n := (b->i->'r'->>0)::numeric+floor(random()*((b->i->'r'->>1)::numeric-(b->i->'r'->>0)::numeric+1));
      if b->i->>'k'='bx' then d := e_add(d,n,'bi',b->i->>'b'); y := y||jsonb_build_array(jsonb_build_object('k','bx','b',(b->i->>'b')::int,'n',n)); else d := e_add(d,n,b->i->>'k'); y := y||jsonb_build_array(jsonb_build_object('k',b->i->>'k','n',n)); end if;
    end loop;
    select data into a from saves where user_id=me; o := jsonb_build_object('n',jsonb_array_length(x->'dr'),'tix',cnt,'list',y); d := e_set(d,'{dx,pt}','null');

  -- campaign -----------------------------------------------------------------------
  when 'm_start' then b := c->'mis'->(p->>'m'); t := (p->>'d')::int; if b is null or t not between 0 and 2 then raise exception 'Unknown mission'; end if;
    if (b ? 'q' and not e_has(d,(b->>'q')::int,'camp')) or t>greatest(e_num(d,'campD',p->>'m'),case when e_has(d,(p->>'m')::int,'camp') then 1 else 0 end) then raise exception 'Mission is locked'; end if;
    delete from eco_fights where uid=me and (done is null or started<now()-interval '2 days'); insert into eco_fights(uid,kind,m,d) values(me,'m',(p->>'m')::int,t) returning * into f; o := jsonb_build_object('id',f.id);
  when 'm_end' then select * into f from eco_fights where id=(p->>'id')::uuid and uid=me and kind='m' and done is null for update; if not found then raise exception 'Battle not found'; end if;
    b := c->'mis'->f.m::text; won := coalesce((p->>'won')::boolean,false); secs := extract(epoch from now()-f.started); s := f.m::text;
    if won and (secs<3+3*(b->>'w')::int or (select count(*) from eco_fights q where q.uid=me and q.kind='m' and q.won and q.done>now()-interval '1 hour')>=200) then won := false; o := '{"slow":true}'; end if;
    sh := won; update eco_fights set done=now(), won=sh where id=f.id;
    m := greatest(e_num(d,'campD',s),case when e_has(d,f.m,'camp') then 1 else 0 end); first := won and m<f.d+1;
    d := e_battle(c,d,false,won,false,case when coalesce((p->>'sur')::boolean,false) and not won then 0 when won then (b->'c'->>f.d)::numeric*case when first then 2 else 1 end else (b->'l'->>f.d)::numeric end,case when won then (b->'x'->>f.d)::numeric*case when first then 2 else 1 end else 0 end,(p->>'dmg')::numeric,secs);
    if first then d := e_add(d,(b->'t'->>f.d)::numeric,'tk'); if not e_has(d,f.m,'camp') then d := e_set(d,'{camp}',case when jsonb_typeof(d->'camp')='array' then d->'camp' else '[]' end||to_jsonb(f.m)); end if; d := e_set(d,array['campD',s],to_jsonb(f.d+1)); end if;

  -- God Mode Reborn
  when 'gm_start' then if e_num(d,'gm','k')>=(c->>'gmk')::int then raise exception 'You already got every kill this week.'; end if; if e_num(d,'gm','ch')<1 then raise exception 'No chances left.'; end if;
    if e_num(d,'gm','ch')>=(c->>'gmx')::int then d := e_set(d,'{gm,nx}',to_jsonb(e_ms()+3600000)); end if; d := e_add(d,-1,'gm','ch');
    delete from eco_fights where uid=me and done is null; insert into eco_fights(uid,kind) values(me,'g') returning * into f; o := jsonb_build_object('id',f.id);
  when 'gm_kill' then select * into f from eco_fights where id=(p->>'id')::uuid and uid=me and kind='g' and done is null for update; if not found then raise exception 'Battle not found'; end if;
    if now()-coalesce(f.lastk,f.started)<interval '4 seconds' or f.started<now()-interval '3 hours' then raise exception 'Too fast'; end if;
    update eco_fights set kills=kills+1, lastk=now() where id=f.id; n := e_num(d,'gm','pd'); m := least((c->>'gmk')::int,e_num(d,'gm','k')+1); d := e_set(e_set(d,'{gm,k}',to_jsonb(m)),'{gm,pd}',to_jsonb(m));
    for y in select value from jsonb_array_elements(c->'gmt') loop if (y->>0)::numeric>n and (y->>0)::numeric<=m then d := e_add(e_add(d,(y->>1)::numeric,'cr'),(y->>2)::numeric,'tk'); o := jsonb_build_object('cr',e_num(o,'cr')+(y->>1)::numeric,'tk',e_num(o,'tk')+(y->>2)::numeric); end if; end loop;

  -- Christmas event: a boss fight (the server rolls and pays the rewards) and the gift shop, paid with Snowflakes (xe.s)
  when 'xb_start' then t := (p->>'d')::int; b := c->'xb'->'r'->t; if b is null or t<0 then raise exception 'Unknown boss'; end if;
    if e_ms()>=(c->>'xoe')::numeric then raise exception 'The event is over.'; end if;
    if t>0 and e_num(d,'xe','w',(t-1)::text)<1 then raise exception 'Beat the boss before this one first.'; end if;
    d := e_xch(c,d); n := e_num(d,'xe','ch'); if n<1 then raise exception 'No chances left.'; end if;
    if e_num(d,'xe','nx')=0 then d := e_set(d,'{xe,nx}',to_jsonb(e_ms()+3600000)); end if; d := e_set(d,'{xe,ch}',to_jsonb(n-1));
    delete from eco_fights where uid=me and done is null; insert into eco_fights(uid,kind,d) values(me,'x',t) returning * into f; o := jsonb_build_object('id',f.id);
  when 'xb_end' then select * into f from eco_fights where id=(p->>'id')::uuid and uid=me and kind='x' and done is null for update; if not found then raise exception 'Battle not found'; end if;
    b := c->'xb'->'r'->f.d; won := coalesce((p->>'won')::boolean,false); secs := extract(epoch from now()-f.started);
    if won and (secs<e_num(b,'s') or f.started<now()-interval '3 hours') then won := false; o := '{"slow":true}'; end if;
    sh := won; update eco_fights set done=now(), won=sh where id=f.id;
    if won then
      for k in select unnest(array['cr','tk','sn']) loop g := (b->k->>0)::numeric+floor(random()*((b->k->>1)::numeric-(b->k->>0)::numeric+1)); o := o||jsonb_build_object(k,g); end loop;
      cnt := e_wpick(b->'bw'); o := o||jsonb_build_object('bx',cnt); if cnt>0 then d := e_add(d,cnt,'bi',b->>'bx'); end if;
      d := e_add(e_add(e_add(d,e_num(o,'cr'),'cr'),e_num(o,'tk'),'tk'),e_num(o,'sn'),'xe','s');
      d := e_add(d,1,'xe','w',f.d::text); end if;
  when 'xs_buy' then i := (p->>'i')::int; b := c->'xb'->'shop'->i; if b is null or i<0 then raise exception 'Not for sale'; end if;
    if e_num(d,'xe','b',i::text)>=e_num(b,'m') then raise exception 'Sold out'; end if; if e_num(d,'xe','s')<e_num(b,'p') then raise exception 'Not enough Snowflakes.'; end if;
    d := e_add(e_add(d,-e_num(b,'p'),'xe','s'),1,'xe','b',i::text);
    if b->>'ty'='hat' then d := e_set(d,'{pko}',case when jsonb_typeof(d->'pko')='array' then d->'pko' else '[]' end||to_jsonb(b->>'k'));
    elsif b->>'ty'='ss' then d := e_add(d,e_num(b,'n'),'ck','ss'); else d := e_rw(c,d,b); end if;

  -- black market: an offer far below what the item is worth is bought by the system
  when 'sys_sell' then k := p->>'k'; i := (p->>'i')::int; s := p->>'c'; n := floor((p->>'p')::numeric); sh := coalesce((p->>'s')::boolean,false); cnt := 0;
    if s not in ('cr','tk') or n<1 or n>coalesce((c->'fl'->k->i->>(case when s='tk' then 1 else 0 end+case when sh then 2 else 0 end))::numeric,0) then raise exception 'Bad price'; end if;
    for y in select distinct value from jsonb_array_elements(p->'us') loop x := e_copy(d,k,i,(y#>>'{}')::bigint); if x is null or (e_num(x,'s')>0)<>sh then raise exception 'You don''t have that item'; end if;
      d := e_rm(d,k,i,(y#>>'{}')::bigint); cnt := cnt+1; end loop;
    d := e_add(d,cnt*floor(n*0.8),s);
  else raise exception 'Unknown action'; end case;

  select data into a from saves where user_id=me;
  if d is distinct from a then perform set_config('fv.eco','1',true); update saves set data=d where user_id=me; perform set_config('fv.eco','0',true); end if;
  if coalesce((p->>'full')::boolean,false) then a := '{}'; end if;
  return jsonb_build_object('p',e_diff(a,d),'o',o,'t',e_ms());
end $$;

-- money and items that come from somewhere else (market, news, season rewards, clans)
create or replace function public.fv_grant(p_uid uuid, p_cr numeric, p_tk numeric, p_bi jsonb default '[]', p_k text default null, p_i int default null, p_item jsonb default null) returns void language plpgsql security definer set search_path=public as $$
declare d jsonb; u numeric;
begin
  if fv_is_owner(p_uid) then update wallets set cr=greatest(0,cr+p_cr), tk=greatest(0,tk+p_tk) where uid=p_uid; return; end if;   -- the owner's own game keeps its own books
  select data into d from saves where user_id=p_uid for update; if d is null then raise exception 'Save not found'; end if;
  if p_cr<0 and e_num(d,'cr')+p_cr<0 then raise exception 'Not enough coins'; end if; if p_tk<0 and e_num(d,'tk')+p_tk<0 then raise exception 'Not enough tokens'; end if;
  d := e_fold(e_add(e_add(d,p_cr,'cr'),p_tk,'tk'),p_bi);
  if p_item is not null then u := e_num(d,'uid')+1; d := e_put(e_set(d,'{uid}',to_jsonb(u)),p_k,p_i,p_item||jsonb_build_object('u',u)); end if;
  perform set_config('fv.eco','1',true); update saves set data=d where user_id=p_uid; perform set_config('fv.eco','0',true);
end $$;

-- THE GUARD ON SAVES: the game may store settings and loadouts, never coins, tokens, items or rewards -----------
create or replace function public.fv_save_guard() returns trigger language plpgsql security definer set search_path=public as $$
declare k text; c jsonb; cur jsonb; own boolean := fv_is_owner(new.user_id); ncr numeric; ntk numeric;
begin
  if not own and coalesce(current_setting('fv.eco',true),'')<>'1' then
    if tg_op='INSERT' then
      select data into cur from saves where user_id=new.user_id;
      if cur is null then select data->'start' into cur from eco_cfg where id=1; end if;
      if cur is null then cur := '{"cr":10000,"tk":100}'; end if;
      if (e_num(new.data,'tk')>e_num(cur,'tk')+3000 or e_num(new.data,'cr')>e_num(cur,'cr')+5000000) and not exists(select 1 from cheat_flags where uid=new.user_id and at>now()-interval '6 hours') then
        insert into cheat_flags(uid,sent_cr,kept_cr,sent_tk,kept_tk) values(new.user_id,least(e_num(new.data,'cr'),9e18)::bigint,e_num(cur,'cr')::bigint,least(e_num(new.data,'tk'),9e18)::bigint,e_num(cur,'tk')::bigint); end if;
    else cur := old.data; end if;
    foreach k in array e_keys() loop if cur ? k then new.data := new.data||jsonb_build_object(k,cur->k); else new.data := new.data-k; end if; end loop;
    -- skill points: never more than the level allows
    select data into c from eco_cfg where id=1;
    if c is not null and jsonb_typeof(new.data->'sk')='object' and (select coalesce(sum(greatest(0,case when jsonb_typeof(value)='number' then (value#>>'{}')::numeric else 999 end)),0) from jsonb_each(new.data->'sk'))>e_lv(c,e_num(new.data,'xp')) then
      new.data := new.data||jsonb_build_object('sk',case when tg_op='UPDATE' and old.data->'sk' is distinct from new.data->'sk' then coalesce(old.data->'sk','{}') else '{}' end); end if;
  end if;
  ncr := least(greatest(0,floor(e_num(new.data,'cr'))),9e18); ntk := least(greatest(0,floor(e_num(new.data,'tk'))),9e18);
  insert into wallets(uid,cr,tk,items) values(new.user_id,ncr::bigint,ntk::bigint,fv_count_items(new.data)) on conflict(uid) do update set cr=excluded.cr, tk=excluded.tk, items=excluded.items, at=now();
  return new;
end $$;

-- mechs taken into battle: built from the server's copy of the items, levels and skills, not from what the game sends
create or replace function public.fv_build(p_uid uuid, b jsonb) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare d jsonb; s jsonb := b->'sel'; k text; a jsonb; w jsonb; own jsonb := '{}'; xs jsonb := '{}'; up jsonb := '{}';
begin
  select data into d from saves where user_id=p_uid; if d is null or fv_is_owner(p_uid) or jsonb_typeof(s)<>'object' then return b; end if;
  if length(b::text)>200000 then raise exception 'Bad mech'; end if;
  if not e_has(d,(s->>'t')::int,'own','t') or not e_has(d,(s->>'l')::int,'own','l') then raise exception 'Bad mech'; end if;
  foreach k in array array['w','mx'] loop
    if jsonb_typeof(s->k)='array' then
      select jsonb_agg(case when jsonb_typeof(v)='number' and e_has(d,(v#>>'{}')::int,'own',case k when 'w' then 'w' else 'm' end) and (select count(*) from jsonb_array_elements(s->k) with ordinality q(v2,n2) where v2=v and n2<=n)<=jsonb_array_length(coalesce(d->'xs'->(case k when 'w' then 'w' else 'm' end)->(v#>>'{}'),'[]')) then v else 'null'::jsonb end order by n) into w from jsonb_array_elements(s->k) with ordinality z(v,n);
      s := s||jsonb_build_object(k,w); end if;
  end loop;
  if jsonb_typeof(s->'m')='number' and not e_has(d,(s->>'m')::int,'own','m') then s := s||'{"m":null}'; end if;
  foreach k in array array['t','l','w','m'] loop
    select coalesce(jsonb_agg(distinct v),'[]') into a from jsonb_array_elements(case k when 't' then jsonb_build_array(s->'t') when 'l' then jsonb_build_array(s->'l') when 'w' then coalesce(s->'w','[]') else jsonb_build_array(s->'m')||coalesce(s->'mx','[]') end) v where jsonb_typeof(v)='number';
    own := own||jsonb_build_object(k,a);
    xs := xs||jsonb_build_object(k,(select coalesce(jsonb_object_agg(v#>>'{}',d->'xs'->k->(v#>>'{}')),'{}') from jsonb_array_elements(a) v where d->'xs'->k ? (v#>>'{}')));
    up := up||jsonb_build_object(k,(select coalesce(jsonb_object_agg(v#>>'{}',d->'up'->k->(v#>>'{}')),'{}') from jsonb_array_elements(a) v where d->'up'->k ? (v#>>'{}')));
  end loop;
  return b||jsonb_build_object('sel',s,'own',own,'xs',xs,'up',up,'sk',coalesce(d->'sk','{}'));
end $$;
create or replace function public.fv_build_guard() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_table_name='arena_players' then new.build := fv_build(new.user_id,new.build); new.stars := coalesce((select stars from ranks where uid=new.user_id),0);
  elsif tg_table_name='arena_queue' then new.build := fv_build(new.user_id,new.build);
  elsif tg_table_name='invites' then if new.src_build is not null then new.src_build := fv_build(new.src,new.src_build); end if; if new.dst_build is not null then new.dst_build := fv_build(new.dst,new.dst_build); end if;
  elsif tg_table_name='arena_matches' then
    if new.a is not null then new.a_build := fv_build(new.a,new.a_build); end if; if new.b is not null then new.b_build := fv_build(new.b,new.b_build); end if;
    if new.a2 is not null then new.a2_build := fv_build(new.a2,new.a2_build); end if; if new.b2 is not null then new.b2_build := fv_build(new.b2,new.b2_build); end if;
  end if; return new;
end $$;
do $$ declare t text; begin foreach t in array array['arena_players','arena_queue','invites','arena_matches'] loop if to_regclass('public.'||t) is not null then
  execute format('drop trigger if exists fv_b_build on public.%I',t);
  execute format('create trigger fv_b_build before insert%s on public.%I for each row execute function public.fv_build_guard()',case when t='arena_matches' then '' when t='invites' then ' or update of src_build, dst_build' else ' or update' end,t); end if; end loop; end $$;

-- RANKED BATTLES also pay their coins and XP here ------------------------------------------------------------
create or replace function public.fv_rank_row(p uuid) returns public.ranks language plpgsql security definer set search_path=public as $$
declare r ranks; cur int := fv_season(); q int; nq int;
begin
  insert into ranks(uid,season) values(p,cur) on conflict do nothing;
  select * into r from ranks where uid=p for update;
  if coalesce(r.season,0)<cur then
    q := 26-fv_rk(r.stars);   -- a new season drops you 3 ranks (not below rank 20)
    if q<=20 and least(20,q+3)<>q then nq := 26-least(20,q+3); r.stars := case when nq<=19 then (nq-1)*5 when nq<=23 then 90+(nq-19)*8 else 122+(nq-23)*10 end; r.streak := 0; end if;
    update ranks set prev_season=season, prev_ap=ap, ap=0, season=cur, stars=r.stars, streak=r.streak where uid=p returning * into r;
  end if;
  return r;
end $$;
do $$ begin if to_regprocedure('public.fv_battle_end0(uuid,boolean)') is null then alter function public.battle_end(uuid,boolean) rename to fv_battle_end0; end if; end $$;
drop function if exists public.battle_end(uuid,boolean);
create or replace function public.battle_end(p_id uuid, p_won boolean, p_x jsonb default '{}') returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); r jsonb; b battles; c jsonb; d jsonb; w boolean; rk boolean := true; sur boolean := coalesce((p_x->>'sur')::boolean,false);
begin
  r := fv_battle_end0(p_id,p_won); if coalesce((r->>'pending')::boolean,false) then return r; end if;
  select * into b from battles where id=p_id and uid=me for update;
  if b.paid or b.done_at is null or fv_is_owner(me) then return r; end if;
  update battles set paid=true where id=p_id;
  if b.match_id is not null then select ranked into rk from arena_matches where id=b.match_id; end if; if not coalesce(rk,true) then return r; end if;
  select data into c from eco_cfg where id=1; select data into d from saves where user_id=me for update; if c is null or d is null then return r; end if;
  w := coalesce(b.won and b.counted,false); d := e_sync(c,d);
  d := e_battle(c,d,true,w,sur,case when w then 5000 when sur then 250 else 500 end,case when w then 500 when sur then 25 else 50 end,(p_x->>'dmg')::numeric,extract(epoch from b.done_at-b.started_at));
  perform set_config('fv.eco','1',true); update saves set data=d where user_id=me; perform set_config('fv.eco','0',true);
  return r||'{"paid":true}';
end $$;

-- last week's placement: the rewards go straight into the account
create or replace function public.season_claim() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); r ranks; p int; pl int; cid uuid; mine bigint; cpl int; c jsonb; x jsonb; cr numeric := 0; tk numeric := 0; bx numeric := 0;
begin
  r := fv_rank_row(me); p := r.season-1;
  if coalesce(r.claimed,0)>=p then return null; end if;
  update ranks set claimed=p where uid=me;
  if coalesce(r.prev_season,0)<>p then return null; end if;
  if r.prev_ap>0 then select 1+count(*) into pl from ranks x where x.uid<>me and (case when x.season=p then x.ap when x.prev_season=p then x.prev_ap else 0 end)>r.prev_ap; end if;
  select clan_id into cid from clan_members where uid=me and role in ('leader','member');
  if cid is not null then
    with t as (select m.clan_id, sum(case when x.season=p then x.ap when x.prev_season=p then x.prev_ap else 0 end) s from clan_members m join ranks x on x.uid=m.uid where m.role in ('leader','member') group by 1)
    select (select s from t where clan_id=cid), 1+(select count(*) from t where s>(select s from t where clan_id=cid)) into mine,cpl;
    if coalesce(mine,0)<=0 then cpl := null; end if;
  end if;
  if not fv_is_owner(me) then select data into c from eco_cfg where id=1;
    for x in select value from jsonb_array_elements(c->'srw'->'p') where pl between coalesce((value->>'lo')::int,1) and (value->>'n')::int union all select value from jsonb_array_elements(c->'srw'->'c') where cpl between coalesce((value->>'lo')::int,1) and (value->>'n')::int loop
      cr := cr+(x->>'cr')::numeric; tk := tk+(x->>'tk')::numeric; bx := bx+(x->>'bx')::numeric; end loop;
    if cr+tk+bx>0 then perform fv_grant(me,cr,tk,jsonb_build_array(jsonb_build_array(2,bx))); end if; end if;
  return jsonb_build_object('season',p,'place',pl,'clan',cpl);
end $$;

-- MARKET: paid and delivered by the server
create or replace function public.fv_take_copy(me uuid, p_k text, p_i int, p_u bigint, p_sh boolean) returns jsonb language plpgsql security definer set search_path=public as $$
declare d jsonb; cp jsonb;
begin
  if p_k not in ('t','l','w','m') then raise exception 'Bad item'; end if;
  select data into d from saves where user_id=me for update; if d is null then raise exception 'Save not found'; end if;
  cp := e_copy(d,p_k,p_i,p_u); if cp is null then raise exception 'You don''t own that copy'; end if;
  if (e_num(cp,'s')>0)<>coalesce(p_sh,false) then raise exception 'That copy does not match the offer'; end if;
  if cp->>'kit'='wc' then raise exception 'Champion weapons can''t be sold'; end if;
  perform set_config('fv.eco','1',true); update saves set data=e_rm(d,p_k,p_i,p_u) where user_id=me; perform set_config('fv.eco','0',true);
  return cp;
end $$;
create or replace function public.market_buy(p_id bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); l market_listings; net bigint;
begin
  perform fv_market_expire();
  select * into l from market_listings where id=p_id for update skip locked;
  if not found then raise exception 'Already sold'; end if;
  if l.seller=me then raise exception 'That is your own offer'; end if;
  if fv_is_owner(me) and not exists(select 1 from wallets where uid=me and case when l.cur='cr' then cr else tk end>=l.price) then raise exception 'Not enough'; end if;
  perform fv_grant(me,case when l.cur='cr' then -l.price else 0 end,case when l.cur='tk' then -l.price else 0 end,'[]',l.k,l.i,l.item||case when l.sh then '{"s":1}'::jsonb else '{}' end);
  delete from market_listings where id=p_id; net := floor(l.price*0.8);
  insert into market_deliveries(uid,cr,tk,note) values(l.seller, case when l.cur='cr' then net else 0 end, case when l.cur='tk' then net else 0 end,
    'sold:'||l.k||':'||l.i||':'||l.price||':'||(l.sh::int)||':'||fv_uname(me));
  insert into market_sales(k,i,sh,cur,price,seller_name,buyer_name) values(l.k,l.i,l.sh,l.cur,l.price,l.seller_name,fv_uname(me));
  return jsonb_build_object('k',l.k,'i',l.i,'sh',l.sh,'item',l.item,'price',l.price,'cur',l.cur,'seller',l.seller_name);
end $$;
create or replace function public.market_bid(p_k text, p_i int, p_sh boolean, p_cur text, p_price bigint, p_q int) returns bigint language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); tot bigint; nid bigint;
begin
  perform fv_market_expire();
  if p_k not in ('t','l','w','m') or p_cur not in ('cr','tk') or p_price is null or p_price<1 or p_price>2000000000 or p_q is null or p_q<1 or p_q>99 then raise exception 'Bad offer'; end if;
  if (select count(*) from market_bids where buyer=me)>=20 then raise exception 'You already have 20 buy offers.'; end if;
  tot := p_price*p_q; if fv_is_owner(me) and not exists(select 1 from wallets where uid=me and case when p_cur='cr' then cr else tk end>=tot) then raise exception 'Not enough'; end if;
  perform fv_grant(me,case when p_cur='cr' then -tot else 0 end,case when p_cur='tk' then -tot else 0 end);
  insert into market_bids(buyer,buyer_name,k,i,sh,cur,price,q,q0) values(me,fv_uname(me),p_k,p_i,coalesce(p_sh,false),p_cur,p_price,p_q,p_q) returning id into nid;
  return nid;
end $$;
create or replace function public.market_claim() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); r jsonb; x jsonb;
begin
  perform fv_market_expire();
  with z as (delete from market_deliveries where uid=me returning *) select coalesce(jsonb_agg(to_jsonb(z)),'[]') into r from z;
  if not fv_is_owner(me) then for x in select value from jsonb_array_elements(r) loop
    perform fv_grant(me,coalesce((x->>'cr')::numeric,0),coalesce((x->>'tk')::numeric,0),'[]',x->>'k',(x->>'i')::int,case when jsonb_typeof(x->'item')='object' then x->'item' end); end loop; end if;
  return r;
end $$;
-- MARKET: open from level 15 (the owner is exempt). Every offer and every sale passes here.
create or replace function public.fv_mk_level() returns trigger language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); lv int;
begin
  if me is null or fv_is_owner(me) then return new; end if;
  select e_lv((select data from eco_cfg where id=1),e_num(s.data,'xp')) into lv from saves s where s.user_id=me;
  if coalesce(lv,1)<15 then raise exception 'The Black Market opens at level 15'; end if;
  return new;
end $$;
drop trigger if exists fv_mk_level on public.market_listings; create trigger fv_mk_level before insert on public.market_listings for each row execute function public.fv_mk_level();
drop trigger if exists fv_mk_level on public.market_bids; create trigger fv_mk_level before insert on public.market_bids for each row execute function public.fv_mk_level();
drop trigger if exists fv_mk_level on public.market_sales; create trigger fv_mk_level before insert on public.market_sales for each row execute function public.fv_mk_level();

-- 2V2 QUEUE: saved mechs fill the empty seats after 20 seconds
create or replace function public.t2_poll() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); q t2_queue; mid uuid;
begin
  update t2_queue set seen_at=now() where me=any(uids) returning * into q;
  if not found then return '{"none":true}'; end if;
  mid := q.match_id;
  if mid is null and q.uids[1]=me then mid := fv_t2_match(q.id, q.created_at<now()-interval '19 seconds'); end if;
  if mid is not null then return (select to_jsonb(m) from arena_matches m where m.id=mid); end if;
  if q.uids[1]=me and q.created_at<now()-interval '21 seconds' then delete from t2_queue where id=q.id; return '{"alone":true}'; end if;
  return null;
end $$;

create or replace function public.news_claim(p_id bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare n news;
begin
  select * into n from news where id=p_id; if not found then return null; end if;
  if exists(select 1 from market_escrow where uid=auth.uid() and u=-p_id) then return null; end if;   -- claimed already
  insert into market_escrow(uid,u) values(auth.uid(),-p_id); perform fv_grant(auth.uid(),coalesce(n.cr,0),coalesce(n.tk,0));
  return jsonb_build_object('cr',n.cr,'tk',n.tk);
end $$;
do $$ begin if to_regprocedure('public.fv_clan_create0(text,jsonb,boolean,integer)') is null then alter function public.clan_create(text,jsonb,boolean,int) rename to fv_clan_create0; end if; end $$;
drop function if exists public.clan_create(text,jsonb,boolean,int);
create or replace function public.clan_create(p_name text, p_flag jsonb, p_priv boolean, p_rr int) returns uuid language plpgsql security definer set search_path=public as $$
declare r uuid; begin r := fv_clan_create0(p_name,p_flag,p_priv,p_rr); if not fv_is_owner(auth.uid()) then perform fv_grant(auth.uid(),-5000,0); end if; return r; end $$;

create or replace function public.save_restore(p_name text, p_days int) returns text language plpgsql security definer set search_path=public,auth as $$
declare u uuid; b save_backups;
begin
  if auth.uid() is not null and not fv_is_owner(auth.uid()) then raise exception 'Owner only'; end if;
  select id into u from auth.users where lower(email)=lower(p_name)||'@players.forgedvanguards.game'; if u is null then raise exception 'Player not found'; end if;
  select * into b from save_backups where uid=u and day<=current_date-p_days order by day desc limit 1; if not found then raise exception 'No backup that old'; end if;
  perform set_config('fv.eco','1',true); update saves set data=b.data, updated_at=now() where user_id=u; perform set_config('fv.eco','0',true);
  insert into sanctions(uid,reload_at) values(u,now()) on conflict(uid) do update set reload_at=now();
  return 'Restored '||p_name||' to '||b.day;
end $$;

-- the owner's game sends the newest prices, odds and items by itself after an update, so new items never need a new query here
create or replace function public.eco_cfg_put(p jsonb) returns text language plpgsql security definer set search_path=public as $$
begin
  if not fv_is_owner(auth.uid()) then raise exception 'Owner only'; end if;
  if jsonb_typeof(p->'it'->'w')<>'array' or jsonb_array_length(p->'it'->'w')<400 or jsonb_array_length(p->'box')<10 then raise exception 'Bad config'; end if;
  insert into eco_cfg(id,data) values(1,p) on conflict(id) do update set data=eco_cfg.data||excluded.data, at=now(); return 'ok';
end $$;
-- ... and when a player opens a newer version first, the database fetches the new list from the website itself. Players send nothing, they only say "look": the address is fixed here,
-- and only a deploy can change that file. At most once a minute. A new domain needs a new address here
alter table public.eco_cfg add column if not exists tried timestamptz;
do $$ begin create extension if not exists http with schema extensions; exception when others then raise notice 'http extension not available: %',sqlerrm; end $$;
create or replace function public.eco_refresh() returns text language plpgsql security definer set search_path=public as $$
declare st int; body text; j jsonb;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update eco_cfg set tried=now() where id=1 and (tried is null or tried<now()-interval '1 minute'); if not found then return 'wait'; end if;
  begin
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','4000');
    execute 'select status, content::text from extensions.http_get($1)' into st, body using 'https://forged-vanguards.overtoxicsnake.workers.dev/eco.json?t='||floor(extract(epoch from now()))::text;
    if st<>200 then return 'no file'; end if; j := body::jsonb;
    if jsonb_typeof(j->'it'->'w') is distinct from 'array' or jsonb_array_length(j->'it'->'w')<400 or jsonb_typeof(j->'box') is distinct from 'array' or jsonb_array_length(j->'box')<10 or coalesce(j->>'h','')='' then return 'bad file'; end if;
    if (select data->>'h' from eco_cfg where id=1) is not distinct from j->>'h' then return 'same'; end if;
    update eco_cfg set data=data||(j-'start'), at=now() where id=1; return 'ok';
  exception when others then return 'failed: '||sqlerrm; end;
end $$;
-- the game shows the TRAITS button only when this function is there (v20)
create or replace function public.trait_ver() returns int language sql stable security definer set search_path=public as $$ select 20 $$;
create or replace function public.eco_ver() returns text language sql stable security definer set search_path=public as $$ select data->>'h' from eco_cfg where id=1 $$;

-- blocked cheating shows up in the owner's inbox
do $$ begin if to_regprocedure('public.fv_pulse0(jsonb)') is null then alter function public.pulse(jsonb) rename to fv_pulse0; end if; end $$;
drop function if exists public.pulse(jsonb);
create or replace function public.pulse(p jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb := fv_pulse0(p);
begin
  if r is null or r ? 'ban' then return r; end if; r := r||'{"eco":1}';
  if fv_is_owner(auth.uid()) then r := r||jsonb_build_object('chf',(select coalesce(jsonb_agg(x order by x.id),'[]') from (select id,uid,fv_uname(uid) name,sent_cr,kept_cr,sent_tk,kept_tk from cheat_flags where id>coalesce((p->>'chf')::bigint,0) and at>now()-interval '14 days' order by id limit 20) x)); end if;
  return r;
end $$;

-- WEEKLY TOURNAMENT: one row per player and week, the best run counts. Runs start and end here, so a score needs a real run behind it.
create table if not exists public.tour_scores(wk int not null, uid uuid not null, score bigint not null default 0, kills int not null default 0, runs int not null default 0, at timestamptz not null default now(), paid boolean not null default false, primary key(wk,uid));
create index if not exists tour_scores_top on public.tour_scores(wk, score desc, kills desc, at);
alter table public.tour_scores enable row level security;
revoke all on public.tour_scores from anon, authenticated;
create or replace function public.fv_tour_wk() returns int language sql stable as $$ select floor((extract(epoch from now())/86400-4)/7)::int $$;
-- the owner plays along but never takes a place; who had the score first wins a tie
create or replace function public.fv_tour_place(p_wk int, p_uid uuid) returns int language sql stable security definer set search_path=public as $$
  select case when fv_is_owner(p_uid) then null else 1+count(*)::int end from tour_scores o, tour_scores m where m.wk=p_wk and m.uid=p_uid and o.wk=p_wk and o.uid<>m.uid and o.score>0
    and ((o.score,o.kills)>(m.score,m.kills) or ((o.score,o.kills)=(m.score,m.kills) and (o.at,o.uid)<(m.at,m.uid))) and not fv_is_owner(o.uid) $$;
-- finished weeks: the top 50 for good (titles, medals) and the mech of the champion
create table if not exists public.tour_hist(wk int not null, uid uuid not null, pl int not null, score bigint not null default 0, build jsonb, primary key(wk,uid));
create index if not exists tour_hist_uid on public.tour_hist(uid, pl);
create table if not exists public.tour_weeks(wk int primary key, at timestamptz not null default now());
alter table public.tour_hist enable row level security; alter table public.tour_weeks enable row level security;
revoke all on public.tour_hist, public.tour_weeks from anon, authenticated;
create or replace function public.fv_tour_close() returns void language plpgsql security definer set search_path=public as $$
declare w int;
begin
  for w in select distinct wk from tour_scores t where wk<fv_tour_wk() and not exists(select 1 from tour_weeks x where x.wk=t.wk) order by 1 loop
    insert into tour_weeks(wk) values(w) on conflict do nothing; if not found then continue; end if;
    insert into tour_hist(wk,uid,pl,score) select w,uid,p,score from (select uid,score,row_number() over(order by score desc,kills desc,at,uid) p from tour_scores where wk=w and score>0 and kills>0 and not fv_is_owner(uid)) q where p<=50 on conflict do nothing;
    update tour_hist h set build=(select a.build from arena_players a where a.user_id=h.uid and a.build ? 'sel' limit 1) where h.wk=w and h.pl=1;
  end loop;
end $$;
-- titles for everybody to see: [uid, title, golds, silvers, bronzes] and last week's champion
create or replace function public.tour_tags() returns jsonb language plpgsql security definer set search_path=public as $$
declare w int := fv_tour_wk();
begin
  if auth.uid() is null then raise exception 'not signed in'; end if; perform fv_tour_close();
  return jsonb_build_object('t',(select coalesce(jsonb_agg(jsonb_build_array(uid,t,a,b,c)),'[]') from (select uid,
      coalesce(min(pl) filter(where wk=w-1 and pl<=3),case when min(pl)<=10 then 4 else 5 end) t, count(*) filter(where pl=1) a, count(*) filter(where pl=2) b, count(*) filter(where pl=3) c
      from tour_hist group by uid order by max(wk) desc, min(pl) limit 1000) q),
    'ch',(select jsonb_build_object('u',uid,'n',fv_uname(uid),'s',score,'wk',wk,'b',build) from tour_hist where wk=w-1 and pl=1));
end $$;
create or replace function public.tour_start() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); f eco_fights;
begin
  if me is null then raise exception 'not signed in'; end if;
  if exists(select 1 from sanctions where uid=me and ban_until>now()) then raise exception 'You are banned'; end if;
  delete from eco_fights where uid=me and done is null; insert into eco_fights(uid,kind,m) values(me,'t',fv_tour_wk()) returning * into f;
  return jsonb_build_object('id',f.id,'wk',f.m);
end $$;
create or replace function public.tour_end(p_id uuid, p_score numeric, p_kills int) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); f eco_fights; cap numeric;
begin
  if me is null then raise exception 'not signed in'; end if;
  select * into f from eco_fights where id=p_id and uid=me and kind='t' and done is null for update; if not found then raise exception 'Battle not found'; end if;
  update eco_fights set done=now(), kills=greatest(0,p_kills) where id=f.id;
  if p_score is null or p_kills is null or p_score<0 or p_kills<0 or p_kills>500 then raise exception 'Bad score'; end if;
  -- the most health all enemies up to this one can have together, and the fastest anybody can destroy them
  select sum(3500*power(1.13,k)) into cap from generate_series(0,p_kills) k;
  if p_score>cap or extract(epoch from now()-f.started)<p_kills*6 or f.started<now()-interval '12 hours' then raise exception 'Bad score'; end if;
  if f.m=fv_tour_wk() then
    insert into tour_scores(wk,uid,score,kills,runs) values(f.m,me,floor(p_score),p_kills,1)
    on conflict(wk,uid) do update set runs=tour_scores.runs+1, at=case when (excluded.score,excluded.kills)>(tour_scores.score,tour_scores.kills) then now() else tour_scores.at end,
      kills=case when (excluded.score,excluded.kills)>(tour_scores.score,tour_scores.kills) then excluded.kills else tour_scores.kills end, score=greatest(excluded.score,tour_scores.score);
  end if;
  return jsonb_build_object('place',case when f.m=fv_tour_wk() then fv_tour_place(f.m,me) end);
end $$;
-- the ranking of this week; the first look in a new week also pays the prizes of the last one you played
create or replace function public.tour_top() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); w int := fv_tour_wk(); r tour_scores; pl int; g int; x jsonb; c jsonb; d jsonb; won jsonb;
begin
  if me is null then raise exception 'not signed in'; end if;
  perform fv_tour_close();
  for r in select * from tour_scores where uid=me and wk<w and not paid order by wk for update loop
    update tour_scores set paid=true where uid=me and wk=r.wk; continue when r.kills<1 or fv_is_owner(me);
    pl := coalesce((select h.pl from tour_hist h where h.wk=r.wk and h.uid=me),fv_tour_place(r.wk,me)); select data into c from eco_cfg where id=1;
    select value into x from jsonb_array_elements(c->'tnr') where pl between (value->>0)::int and (value->>1)::int limit 1; continue when x is null;
    -- the gun of that week: 1 = Champion edition (shiny, Champion Gold), 2 = the normal one
    g := case when coalesce((x->>7)::int,0)>0 then (c->'tng'->>(r.wk%greatest(1,jsonb_array_length(c->'tng'))))::int end;
    perform fv_grant(me,(x->>4)::numeric,(x->>2)::numeric,jsonb_build_array(jsonb_build_array((x->>5)::int,(x->>6)::int)),case when g is not null then 'w' end,g,
      case when g is null then null when (x->>7)::int=1 then jsonb_build_object('x',0,'s',1,'kit','wc') else '{"x":0}'::jsonb end);
    if (x->>3)::int>0 then select data into d from saves where user_id=me for update; d := e_add(d,(x->>3)::numeric,'ck','ss');
      perform set_config('fv.eco','1',true); update saves set data=d where user_id=me; perform set_config('fv.eco','0',true); end if;
    won := jsonb_build_object('wk',r.wk,'place',pl,'gun',g);
  end loop;
  return jsonb_build_object('wk',w,'won',won,'n',(select count(*) from tour_scores where wk=w and score>0),
    'me',(select jsonb_build_object('place',fv_tour_place(w,me),'score',score,'kills',kills) from tour_scores where wk=w and uid=me and score>0),
    'top',(select coalesce(jsonb_agg(jsonb_build_object('place',q.p,'u',q.uid,'name',fv_uname(q.uid),'score',q.score,'kills',q.kills,'me',q.uid=me) order by q.score desc,q.kills desc,q.at),'[]') from
      (select uid,score,kills,at,case when own then null else row_number() over(partition by own order by score desc,kills desc,at,uid) end p from (select t.*,fv_is_owner(uid) own from tour_scores t where wk=w and score>0) z order by score desc,kills desc,at limit 50) q));
end $$;

-- REAL MONEY (PayNow). The game asks the edge function "pay" for a purchase, the function makes an order here (pay_start), then a checkout at PayNow. When PayNow says it is paid
-- (signed message), pay_hook hands the things over, once. What an item is and costs comes from eco_cfg "pay": m = off/test/live, t = who may buy in test mode,
-- i = item -> {n name, c cents, g what it gives, u until, f from, o once per player}. No names, emails or addresses of buyers are stored.
create table if not exists public.pay_orders(id uuid primary key default gen_random_uuid(), uid uuid not null, item text not null, at timestamptz not null default now(), chk text unique, done timestamptz);
create index if not exists pay_orders_u on public.pay_orders(uid, at desc);
create table if not exists public.pay_log(oid text primary key, ord uuid, uid uuid, item text, g jsonb, n int not null default 0, sub numeric, total numeric, cur text, state text not null default 'new', refunded numeric not null default 0, at timestamptz not null default now(), back timestamptz);
create table if not exists public.pay_products(item text primary key, pid text not null, price int not null, name text not null);
create table if not exists public.pay_hooks(ev text primary key, hid text not null, url text not null, secret text not null);
create table if not exists public.pay_customers(uid uuid primary key, cid text not null);
-- v18: an order remembers what was bought (contents, price, PayNow product), so a changed or ended offer still arrives and is taken back correctly
alter table public.pay_orders add column if not exists g jsonb, add column if not exists c int, add column if not exists pid text;
create table if not exists public.pay_events(id text primary key, at timestamptz not null default now());   -- messages already handled: PayNow can send the same one again
create table if not exists public.pay_errors(ev text not null, oid text not null, err text, n int not null default 1, at timestamptz not null default now(), last timestamptz not null default now(), primary key(ev,oid));   -- messages that failed; gone again once they work
create table if not exists public.pay_store(id int primary key default 1 check(id=1), sid text not null);   -- which PayNow store the saved products, customers and webhooks belong to
do $$ declare t text; begin foreach t in array array['pay_orders','pay_log','pay_products','pay_hooks','pay_customers','pay_events','pay_errors','pay_store'] loop
  execute 'alter table public.'||t||' enable row level security'; execute 'revoke all on public.'||t||' from anon, authenticated'; end loop; end $$;
create or replace function public.fv_pay_test(c jsonb, p_uid uuid) returns boolean language sql stable security definer set search_path=public as $$ select coalesce(c->'pay'->'t' ? fv_uname(p_uid),false) $$;
-- hands over (s = 1) or takes back (s = -1). Taking back: tokens and credits may go below zero (owner), used-up boxes, kits and stars are paid back with what they cost
create or replace function public.e_buy(c jsonb, d jsonb, g jsonb, s int) returns jsonb language plpgsql as $$
declare x jsonb; n numeric; h numeric; k text; u bigint; j int; b jsonb;
begin
  d := e_add(e_add(d,s*e_num(g,'tk'),'tk'),s*e_num(g,'cr'),'cr');
  for x in select value from jsonb_array_elements(coalesce(g->'bx','[]')) loop n := (x->>1)::numeric; h := case when s>0 then n else least(n,e_num(d,'bi',x->>0)) end;
    d := e_add(d,s*h,'bi',x->>0); b := c->'box'->(x->>0)::int; if h<n then d := e_add(d,-(n-h)*e_num(b,'p'),case when e_num(b,'t')>0 then 'tk' else 'cr' end); end if; end loop;
  n := e_num(g,'ss'); if n>0 then h := case when s>0 then n else least(n,e_num(d,'ck','ss')) end; d := e_add(d,s*h,'ck','ss'); d := e_add(d,-(n-h)*e_num(c,'pay','bk','ss'),'tk'); end if;
  n := e_num(g,'kt'); k := c->>'ukit';
  if n>0 and s>0 then for j in 1..n::int loop d := e_give(d,'m',k::int,false); end loop;
  elsif n>0 then h := 0; for u in select (value->>'u')::bigint from jsonb_array_elements(coalesce(d->'xs'->'m'->k,'[]')) limit n::int loop d := e_rm(d,'m',k::int,u); h := h+1; end loop; d := e_add(d,-(n-h)*e_num(c,'pay','bk','kt'),'tk'); end if;
  if e_num(g,'h')>0 then d := e_set(d,'{prem}',to_jsonb(greatest(case when s>0 then e_ms() else 0 end,e_num(d,'prem'))+s*e_num(g,'h')*3600000)); if s>0 and g ? 'pi' then d := e_set(d,'{premI}',g->'pi'); end if; end if;
  if e_num(g,'bp')>0 and (s>0 or not g ? 'bs' or e_num(g,'bs')=e_num(d,'bp','s')) then d := e_set(d,'{bp,paid}',to_jsonb(greatest(s,0))); end if;
  if g ? 'o' then d := e_set(d,'{xof}',(case when jsonb_typeof(d->'xof')='array' then d->'xof' else '[]' end - (g->>'o'))||case when s>0 then jsonb_build_array(g->>'o') else '[]' end); end if;
  return d;
end $$;
create or replace function public.pay_start(p_i text) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); c jsonb; d jsonb; x jsonb; r uuid; ts boolean;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if fv_is_owner(me) then raise exception 'The owner account can''t buy with real money'; end if;
  if exists(select 1 from sanctions where uid=me and ban_until>now()) then raise exception 'You are banned'; end if;
  select data into c from eco_cfg where id=1; ts := fv_pay_test(c,me);
  if coalesce(c->'pay'->>'m','off') not in ('test','live') or (c->'pay'->>'m'='test' and not ts) then raise exception 'Coming soon'; end if;
  x := c->'pay'->'i'->p_i; if x is null then raise exception 'Not for sale'; end if;
  if (x ? 'u' and e_ms()>=e_num(x,'u')) or (x ? 'f' and e_ms()<e_num(x,'f')) then raise exception 'This offer has ended'; end if;
  select data into d from saves where user_id=me; if d is null then raise exception 'Save not ready, try again'; end if; d := e_sync(c,d);
  if x->'g' ? 'o' and jsonb_typeof(d->'xof')='array' and d->'xof' ? (x->'g'->>'o') then raise exception 'You already have this offer'; end if;
  if e_num(x,'g','bp')>0 and e_num(d,'bp','paid')>0 then raise exception 'You already have the Premium Pass'; end if;
  if e_num(x,'g','h')>0 and not x->'g' ? 'tk' and e_num(d,'prem')>e_ms() then raise exception 'Premium is already active'; end if;
  if (select count(*) from pay_orders where uid=me and at>now()-interval '1 hour')>=30 then raise exception 'Too many tries. Wait a bit.'; end if;
  insert into pay_orders(uid,item,g,c) values(me,p_i,x->'g',(x->>'c')::int) returning id into r;
  return jsonb_build_object('o',r,'test',ts);
end $$;
create or replace function public.pay_state(p_id uuid) returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object('done',done is not null) from pay_orders where id=p_id and uid=auth.uid() $$;
-- may this player start the set-up of the products? (the owner and the test accounts)
create or replace function public.pay_admin() returns boolean language sql stable security definer set search_path=public as $$
  select coalesce(fv_is_owner(auth.uid()) or fv_pay_test((select data from eco_cfg where id=1),auth.uid()),false) $$;
-- everything the edge function keeps here. Only the function itself can call it
create or replace function public.pay_srv(p_op text, p jsonb default '{}') returns jsonb language plpgsql security definer set search_path=public as $$
declare c jsonb; o pay_orders;
begin
  if p_op='cfg' then select data->'pay' into c from eco_cfg where id=1;
    return jsonb_build_object('pay',c,'sid',(select sid from pay_store where id=1),'prod',(select coalesce(jsonb_object_agg(item,jsonb_build_object('pid',pid,'price',price,'name',name)),'{}') from pay_products),
      'hook',(select coalesce(jsonb_object_agg(ev,jsonb_build_object('id',hid,'url',url,'secret',secret)),'{}') from pay_hooks));
  elsif p_op='prod' then insert into pay_products values(p->>'item',p->>'pid',(p->>'price')::int,p->>'name') on conflict(item) do update set pid=excluded.pid,price=excluded.price,name=excluded.name;
  elsif p_op='hook' then insert into pay_hooks values(p->>'ev',p->>'id',p->>'url',p->>'secret') on conflict(ev) do update set hid=excluded.hid,url=excluded.url,secret=excluded.secret;
  elsif p_op='order' then select * into o from pay_orders where id=(p->>'o')::uuid; if not found then raise exception 'no order'; end if;
    return jsonb_build_object('item',o.item,'uid',o.uid,'name',fv_uname(o.uid),'cid',(select cid from pay_customers where uid=o.uid),'item_cfg',(select data->'pay'->'i'->o.item from eco_cfg where id=1));
  elsif p_op='cust' then insert into pay_customers values((p->>'uid')::uuid,p->>'cid') on conflict(uid) do update set cid=excluded.cid;
  elsif p_op='chk' then update pay_orders set chk=p->>'chk', pid=p->>'pid' where id=(p->>'o')::uuid;
  elsif p_op='store' then   -- another store (or PayNow's test environment): nothing saved for the old one is valid there
    if exists(select 1 from pay_store where id=1 and sid<>p->>'sid') then delete from pay_products; delete from pay_hooks; delete from pay_customers; end if;
    insert into pay_store(id,sid) values(1,p->>'sid') on conflict(id) do update set sid=excluded.sid;
  elsif p_op='fail' then insert into pay_errors(ev,oid,err) values(coalesce(p->>'ev','?'),coalesce(p->>'oid','?'),left(p->>'err',300)) on conflict(ev,oid) do update set err=excluded.err, n=pay_errors.n+1, last=now();
  else raise exception 'unknown'; end if;
  return '{}';
end $$;
create or replace function public.pay_hook(p jsonb) returns text language plpgsql security definer set search_path=public as $$
declare c jsonb; l pay_log; o pay_orders; d jsonb; t text := p->>'oid'; ev text := p->>'ev'; cb text := lower(coalesce(p->>'cb','')); q int; pr text; give boolean := false; take boolean := false; isfull boolean := false;
begin
  if coalesce(t,'')='' then raise exception 'no order id'; end if;
  if ev='ON_REFUND' and coalesce(p->>'st','completed')<>'completed' then return 'skipped'; end if;
  insert into pay_log(oid) values(t) on conflict do nothing; select * into l from pay_log where oid=t for update;
  if coalesce(p->>'eid','')<>'' then insert into pay_events(id) values(p->>'eid') on conflict do nothing; if not found then return 'already handled'; end if; end if;   -- (undone by itself when something below fails)
  delete from pay_errors x where x.ev=p->>'ev' and x.oid=t;
  select data into c from eco_cfg where id=1;
  if ev='ON_ORDER_COMPLETED' then
    if l.state not in ('new','no order') then return 'already '||l.state; end if;   -- the same message can come again
    select * into o from pay_orders where chk=p->>'chk';
    if o.id is null then delete from pay_events where id=p->>'eid'; update pay_log set state='no order', sub=(p->>'sub')::numeric, total=(p->>'total')::numeric, cur=p->>'cur' where oid=t; return 'no order'; end if;
    pr := coalesce(o.pid,(select pid from pay_products where item=o.item)); select sum((value->>'q')::int) into q from jsonb_array_elements(p->'lines') where value->>'pid'=pr;
    o.g := coalesce(o.g,c->'pay'->'i'->o.item->'g');
    if coalesce(q,0)<1 or o.g is null then raise exception 'unknown product'; end if;   -- PayNow tries again later, and it shows up in pay_problems
    if o.g ? 'o' or e_num(o.g,'bp')>0 then q := 1; end if; q := least(q,100);   -- (least and greatest skip nulls, so only after the check)
    update pay_log set ord=o.id, uid=o.uid, item=o.item, g=o.g, n=q, sub=(p->>'sub')::numeric, total=(p->>'total')::numeric, cur=p->>'cur' where oid=t returning * into l;
    give := l.back is null;
  elsif ev='ON_REFUND' then update pay_log set refunded=refunded+coalesce((p->>'amount')::numeric,0) where oid=t returning * into l;
    if l.state='new' then raise exception 'refund before order'; end if;
    isfull := l.refunded>=least(l.sub,l.total)*0.95;   -- measured by what was really paid (a coupon makes total smaller than sub). A part refund takes nothing back
    if isfull and l.state in ('no order','double') then update pay_log set state='refunded', back=now() where oid=t; return 'refunded, nothing was given'; end if;
    take := l.state='paid' and isfull;
  elsif ev='ON_CHARGEBACK' then if l.state='new' then raise exception 'chargeback before order'; end if; take := l.state='paid';
  elsif ev='ON_CHARGEBACK_CLOSED' then give := l.state='chargeback' and cb in ('won','closed');   -- closed = the bank only asked, no money was taken
    if l.state='chargeback' and cb not in ('won','closed','lost') then insert into pay_errors(ev,oid,err) values(p->>'ev',t,'unknown outcome: '||cb); end if;
  else return 'skipped'; end if;
  if not give and not take then return 'nothing to do ('||l.state||')'; end if;
  select data into d from saves where user_id=l.uid for update; if d is null then raise exception 'Save not found'; end if;
  d := e_sync(c,d);
  if give and e_num(l.g,'bp')>0 then
    if ev='ON_ORDER_COMPLETED' and e_num(d,'bp','paid')>0 then update pay_log set state='double' where oid=t; return 'double '||l.item; end if;   -- two payment pages were open: the owner refunds one
    l.g := l.g||jsonb_build_object('bs',e_num(d,'bp','s')); update pay_log set g=l.g where oid=t;
  end if;
  for i in 1..l.n loop d := e_buy(c,d,l.g,case when give then 1 else -1 end); end loop;
  if not fv_is_owner(l.uid) then perform set_config('fv.eco','1',true); update saves set data=d where user_id=l.uid; perform set_config('fv.eco','0',true); end if;
  update pay_log set state=case when give then 'paid' when ev='ON_REFUND' then 'refunded' else 'chargeback' end, back=case when take then now() end where oid=t;
  if give then update pay_orders set done=now() where id=l.ord; end if;
  return (case when give then 'given ' else 'taken back ' end)||l.item||' x'||l.n;
end $$;
-- for the owner, in the SQL Editor:  select * from pay_problems;   (empty = every payment was handled)
create or replace view public.pay_problems as
  select 'message failed' what, ev||': '||err info, oid paynow_order, null::text player, null::text item, n tries, last at from pay_errors
  union all select case state when 'double' then 'paid twice for the Premium Pass: refund this order' else 'paid outside the game, nothing given: refund this order' end, total||' '||coalesce(cur,''), oid, fv_uname(uid), item, 1, at from pay_log where state in ('double','no order');
revoke all on public.pay_problems from public, anon, authenticated;

do $$ declare f record; begin
  for f in select p.oid::regprocedure::text s, proname n from pg_proc p where pronamespace='public'::regnamespace and (proname like 'e\_%' or proname in ('fv_grant','fv_save_guard','fv_build','fv_build_guard','fv_rank_row','fv_battle_end0','fv_take_copy','fv_mk_level','fv_clan_create0','fv_pulse0','fv_tour_wk','fv_tour_place','fv_tour_close','fv_pay_test','pay_hook','pay_srv')) loop
    execute 'revoke execute on function '||f.s||' from public, anon, authenticated'; end loop;
  for f in select p.oid::regprocedure::text s from pg_proc p where pronamespace='public'::regnamespace and proname in ('eco','trait_ver','battle_end','season_claim','market_buy','market_bid','market_claim','news_claim','clan_create','save_restore','eco_cfg_put','eco_ver','eco_refresh','pulse','tour_start','tour_end','tour_top','tour_tags','pay_start','pay_state','pay_admin') loop
    execute 'revoke execute on function '||f.s||' from public, anon'; execute 'grant execute on function '||f.s||' to authenticated'; end loop;
end $$;
grant execute on function public.pay_hook(jsonb), public.pay_srv(text,jsonb) to service_role;   -- only the edge function "pay"
