begin;
create table if not exists public.hub_case_shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  case_key text not null check (case_key ~ '^[a-z][a-z0-9-]{0,39}$'),
  deal_id text not null check (deal_id ~ '^[0-9]{1,20}$'),
  deal_name text not null,
  token text not null unique check (token ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '180 days',
  unique (user_id, request_id)
);
create index if not exists hub_case_shares_owner_recent on public.hub_case_shares(user_id, created_at desc);
create table if not exists public.hub_case_events (
  share_id uuid not null references public.hub_case_shares(id) on delete cascade,
  session_id uuid not null,
  event_id uuid not null,
  kind text not null check (kind in ('open','scenario')),
  snapshot jsonb,
  created_at timestamptz not null default now(),
  primary key (share_id, event_id),
  check ((kind = 'open' and snapshot is null) or (kind = 'scenario' and snapshot is not null and jsonb_typeof(snapshot) = 'object'))
);
create index if not exists hub_case_events_recent on public.hub_case_events(share_id, created_at desc);
create unique index if not exists hub_case_events_open_once on public.hub_case_events(share_id, session_id) where kind = 'open';
alter table public.hub_case_shares enable row level security;
alter table public.hub_case_events enable row level security;
revoke all on public.hub_case_shares, public.hub_case_events from public, anon, authenticated;
grant all on public.hub_case_shares, public.hub_case_events to service_role;

create or replace function public.hub_create_case_share(p_user uuid, p_request uuid, p_case text, p_deal text, p_name text, p_token text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare existing public.hub_case_shares%rowtype;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user::text, 27));
  select * into existing from public.hub_case_shares where user_id = p_user and request_id = p_request;
  if found then
    if existing.case_key <> p_case or existing.deal_id <> p_deal then return jsonb_build_object('error','request_conflict'); end if;
  else
    if (select count(*) from public.hub_case_shares where user_id = p_user and created_at > now() - interval '1 hour') >= 30 then
      return jsonb_build_object('error','rate_limit');
    end if;
    insert into public.hub_case_shares(user_id,request_id,case_key,deal_id,deal_name,token)
      values (p_user,p_request,p_case,p_deal,p_name,p_token) returning * into existing;
  end if;
  return jsonb_build_object('token',existing.token,'expiresAt',existing.expires_at);
end $$;

create or replace function public.hub_record_case_event(p_token text, p_case text, p_session uuid, p_event uuid, p_kind text, p_snapshot jsonb)
returns text language plpgsql security invoker set search_path = '' as $$
declare target public.hub_case_shares%rowtype;
begin
  select * into target from public.hub_case_shares where token = p_token and case_key = p_case and expires_at > now() for update;
  if not found then return 'unavailable'; end if;
  if exists (select 1 from public.hub_case_events where share_id = target.id and (event_id = p_event or (p_kind = 'open' and kind = 'open' and session_id = p_session))) then return 'duplicate'; end if;
  if (select count(*) from public.hub_case_events where share_id = target.id and created_at > now() - interval '1 day') >= 500 then return 'rate_limit'; end if;
  if p_kind = 'scenario' and not exists (select 1 from public.hub_case_events where share_id = target.id and session_id = p_session and kind = 'open') then return 'unavailable'; end if;
  insert into public.hub_case_events(share_id,session_id,event_id,kind,snapshot) values (target.id,p_session,p_event,p_kind,p_snapshot);
  return 'recorded';
end $$;

create or replace function public.hub_case_activity(p_user uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(summary order by created_at desc), '[]'::jsonb) from (
    select s.created_at,jsonb_build_object('caseKey',s.case_key,'dealId',s.deal_id,'dealName',s.deal_name,'createdAt',s.created_at,'expiresAt',s.expires_at,
      'sessions',(select count(*) from public.hub_case_events e where e.share_id=s.id and kind='open'),
      'scenarioCount',(select count(*) from public.hub_case_events e where e.share_id=s.id and kind='scenario'),
      'lastAt',(select max(created_at) from public.hub_case_events e where e.share_id=s.id),
      'scenarios',(select coalesce(jsonb_agg(jsonb_build_object('at',e.created_at,'snapshot',e.snapshot) order by e.created_at desc),'[]'::jsonb)
        from (select created_at,snapshot from public.hub_case_events where share_id=s.id and kind='scenario' order by created_at desc limit 15) e)
    ) summary from (select * from public.hub_case_shares where user_id=p_user order by created_at desc limit 50) s
  ) recent;
$$;
revoke all on function public.hub_create_case_share(uuid,uuid,text,text,text,text), public.hub_record_case_event(text,text,uuid,uuid,text,jsonb), public.hub_case_activity(uuid) from public, anon, authenticated;
grant execute on function public.hub_create_case_share(uuid,uuid,text,text,text,text), public.hub_record_case_event(text,text,uuid,uuid,text,jsonb), public.hub_case_activity(uuid) to service_role;
commit;
