-- Forged Vanguards part 3: 2V2 parties with one real leader, invite cancel / busy. Run AFTER social2.sql and security_fix.sql. Safe to run again.
alter table public.invites add column if not exists n int not null default 0;          -- goes up each time the leader starts a match
alter table public.invites add column if not exists foes jsonb;                        -- the enemies both party members fight
alter table public.invites add column if not exists src_seen timestamptz default now();
alter table public.invites add column if not exists dst_seen timestamptz default now();

-- open invitations sent to me in the last minute (server clock, so a wrong PC clock can't hide them)
create or replace function public.invites_open() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'src',src,'src_name',src_name,'kind',kind,'left',greatest(0,60-extract(epoch from now()-created_at)))),'[]')
  from invites where dst=auth.uid() and status='open' and created_at>now()-interval '58 seconds' $$;

-- the sender takes an invitation back
create or replace function public.invite_cancel(p_id bigint) returns void language sql security definer set search_path=public as $$
  update invites set status='gone' where id=p_id and src=auth.uid() and status='open' $$;

-- the invited player is already in a party, a queue or a battle
create or replace function public.invite_busy(p_id bigint) returns void language sql security definer set search_path=public as $$
  update invites set status='busy' where id=p_id and dst=auth.uid() and status='open' $$;

-- party: the inviter is the leader. acc = waiting, queue = searching, go = match started, left = party over
create or replace function public.party_set(p_id bigint, p_st text, p_foes jsonb) returns void language plpgsql security definer set search_path=public as $$
declare v invites; me uuid := auth.uid();
begin
  select * into v from invites where id=p_id and kind='2v2' and me in (src,dst) for update;
  if not found or v.status not in ('acc','queue','go') then raise exception 'Party is gone'; end if;
  if p_st not in ('acc','queue','go','left') then raise exception 'Bad party state'; end if;
  if p_st<>'left' and v.src<>me then raise exception 'Only the party leader can start the queue'; end if;
  if length(coalesce(p_foes::text,''))>200000 then raise exception 'Too big'; end if;
  update invites set status=p_st, n=n+case when p_st='go' then 1 else 0 end, foes=case when p_st='go' then p_foes else foes end where id=p_id;
end $$;

create or replace function public.party_state(p_id bigint, p_n int) returns jsonb language plpgsql security definer set search_path=public as $$
declare v invites; me uuid := auth.uid();
begin
  update invites set src_seen=case when src=me then now() else src_seen end, dst_seen=case when dst=me then now() else dst_seen end
    where id=p_id and kind='2v2' and me in (src,dst) returning * into v;
  if not found then return jsonb_build_object('status','left'); end if;
  return jsonb_build_object('status',case when v.status in ('acc','queue','go') and least(v.src_seen,v.dst_seen)<now()-interval '150 seconds' then 'left' else v.status end,
    'n',v.n,'foes',case when v.n>p_n then v.foes end);
end $$;

-- answering also starts the party's "still here" clocks
create or replace function public.fv_inv_seen() returns trigger language plpgsql set search_path=public as $$
begin if new.status='acc' and old.status='open' then new.src_seen := now(); new.dst_seen := now(); end if; return new; end $$;
drop trigger if exists fv_inv_seen on public.invites;
create trigger fv_inv_seen before update on public.invites for each row execute function public.fv_inv_seen();

revoke execute on function public.invites_open(), public.invite_cancel(bigint), public.invite_busy(bigint), public.party_set(bigint,text,jsonb), public.party_state(bigint,int), public.fv_inv_seen() from public, anon;
grant execute on function public.invites_open(), public.invite_cancel(bigint), public.invite_busy(bigint), public.party_set(bigint,text,jsonb), public.party_state(bigint,int) to authenticated;
