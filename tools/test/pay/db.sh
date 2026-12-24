set -e
D=$(mktemp -d /tmp/pgXXXX);chown postgres $D
B=$(ls -d /usr/lib/postgresql/*/bin|tail -1);F=/home/claude/forged-vanguards/supabase/src/anticheat.sql
su postgres -c "$B/initdb -D $D/d -A trust >/dev/null && $B/pg_ctl -D $D/d -o '-p 5546 -k $D' -l $D/l -w start >/dev/null"
trap 'su postgres -c "$B/pg_ctl -D $D/d -m fast stop >/dev/null"' EXIT
Q="psql -h $D -p 5546 -U postgres -v ON_ERROR_STOP=1 -q"
$Q <<'S'
create role anon;create role authenticated;create role service_role;create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.u',true),'')::uuid $$;
create table saves(user_id uuid primary key,data jsonb,updated_at timestamptz);create table sanctions(uid uuid primary key,ban_until timestamptz);
create table eco_cfg(id int primary key,data jsonb);create function fv_season() returns int language sql as $$ select 1 $$;
create function fv_uname(p uuid) returns text language sql as $$ select case right(p::text,2) when '01' then 'ANJU_DEV' else 'BOB' end $$;create function fv_is_owner(p uuid) returns boolean language sql as $$ select right(p::text,2)='99' $$;
S
(sed -n '15,236p' $F | sed '/^create or replace function public.eco(/,$d'; sed -n '/^-- REAL MONEY/,/^do \$\$ declare f record/p' $F | sed '$d') | $Q
python3 - <<'P' | $Q
import json;c=open('/home/claude/forged-vanguards/supabase/anticheat.sql').read();i=c.rindex('insert into public.eco_cfg');j=c.index('$cfg$',i)+5;k=c.index('$cfg$',j)
print("insert into eco_cfg values(1,$cfg$"+c[j:k]+"$cfg$::jsonb);")
P
$Q <<'S'
create function u(i int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000'||lpad(i::text,2,'0'))::uuid $$;
insert into saves select u(i),(select (data->'start')||'{"cr":0,"tk":0}' from eco_cfg) from unnest(array[1,2,99]) i;
create function try(q text) returns text language plpgsql as $$ declare r text; begin execute q into r; return r; exception when others then return 'ERR '||sqlerrm; end $$;
create function st(i int) returns text language sql as $$ select format('tk %s cr %s bi %s ss %s kits %s prem %sh pass %s xof %s',data->>'tk',data->>'cr',data->'bi',data->'ck'->>'ss',jsonb_array_length(coalesce(data->'xs'->'m'->'294','[]')),round(greatest(0,e_num(data,'prem')-e_ms())/3600000),data->'bp'->>'paid',data->'xof') from saves where user_id=u(i) $$;
create function mode(m text) returns void language sql as $$ update eco_cfg set data=jsonb_set(data,'{pay,m}',to_jsonb(m)) $$;
insert into pay_products select key,'P'||key,(value->>'c')::int,value->>'n' from eco_cfg,jsonb_each(data->'pay'->'i');
create function ord(i text) returns uuid language plpgsql as $$ declare o uuid; begin o:=(pay_start(i)->>'o')::uuid; perform pay_srv('chk',jsonb_build_object('o',o,'chk','C'||o)); return o; end $$;
create function done(o uuid,oid text,i text,q int default 1) returns text language sql as $$ select try(format('select pay_hook(%L)',jsonb_build_object('ev','ON_ORDER_COMPLETED','oid',oid,'chk','C'||o,'sub',1000,'total',1000,'cur','usd','lines',jsonb_build_array(jsonb_build_object('pid','P'||i,'q',q))))) $$;
create function rf(oid text,a int,ev text default 'ON_REFUND',cb text default '') returns text language sql as $$ select try(format('select pay_hook(%L)',jsonb_build_object('ev',ev,'oid',oid,'amount',a,'cb',cb))) $$;
do $$ declare o uuid; k text; a jsonb; b jsonb; n int:=0; bad int:=0; begin
 perform set_config('t.u',u(1)::text,false);
 raise notice 'off: %',try($q$select pay_start('p0')$q$); perform mode('test'); raise notice 'c1 too early: %',try($q$select pay_start('c1')$q$);
 for k in select key from eco_cfg,jsonb_each(data->'pay'->'i') order by 1 loop
   update saves set data=(select (data->'start')||'{"cr":0,"tk":0,"premI":"x"}' from eco_cfg) where user_id=u(1); perform mode('test');
   if k='c1' then update eco_cfg set data=data #- '{pay,i,c1,f}'; end if;
   update saves set data=e_sync((select data from eco_cfg),data); select data into a from saves where user_id=u(1);
   o:=ord(k); if done(o,'O'||k,k) not like 'given%' then raise notice 'BAD give % %',k,done(o,'O'||k,k); bad:=bad+1; end if;
   if n<100 and k in ('p0','b3','u0','c0','x3','m4','bp') then raise notice '% -> %',k,st(1); end if;
   if done(o,'O'||k,k) not like 'already%' or not (pay_state(o)->>'done')::boolean then bad:=bad+1; end if;
   if k in ('x0','bp','m3') then raise notice '% twice: %',k,try(format('select pay_start(%L)',k)); end if;
   if rf('O'||k,300) not like 'nothing%' then raise notice 'BAD part'; bad:=bad+1; end if;
   if rf('O'||k,700) not like 'taken%' then raise notice 'BAD refund %',k; bad:=bad+1; end if;
   select data into b from saves where user_id=u(1); n:=n+1;
   if (a->'tk',a->'cr',coalesce(a->'bi','{}')) is distinct from (b->'tk',b->'cr',(select coalesce(jsonb_object_agg(key,value),'{}') from jsonb_each(b->'bi') where value<>'0' or a->'bi' ? key)) or e_num(b,'prem')>e_ms() or e_num(b,'bp','paid')<>0 or a->'xs'->'m'->'294' is distinct from b->'xs'->'m'->'294' or a->'own' is distinct from b->'own' then bad:=bad+1; raise notice 'BAD back % %',k,st(1); end if;
 end loop; raise notice '% items bought and refunded, % bad',n,bad;
 update saves set data=(select (data->'start')||'{"cr":0,"tk":0}' from eco_cfg) where user_id=u(1); o:=ord('b3'); perform done(o,'Z1','b3'); update saves set data=data||'{"tk":0,"cr":0,"bi":{"4":1}}' where user_id=u(1); raise notice 'used up, chargeback: % %',rf('Z1',1000,'ON_CHARGEBACK'),st(1); raise notice 'won: % %',rf('Z1',0,'ON_CHARGEBACK_CLOSED','won'),st(1);
 o:=ord('p0'); raise notice 'x3: % / other product: %',done(o,'Z2','p0',3),done(ord('p0'),'Z3','p4'); raise notice 'unknown checkout: % / refund before order: %',done(u(5),'Z4','p0'),rf('Z9',5);
 perform set_config('t.u',u(2)::text,false); raise notice 'bob in test: %',try($q$select pay_start('p0')$q$); perform mode('live'); raise notice 'bob live test flag: %',pay_start('p0')->>'test'; raise notice 'bob admin %',pay_admin();
 perform set_config('t.u',u(99)::text,false); raise notice 'owner: % admin %',try($q$select pay_start('p0')$q$),pay_admin(); end $$;
S
