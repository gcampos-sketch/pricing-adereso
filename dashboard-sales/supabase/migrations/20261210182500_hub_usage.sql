-- Product adoption, separate from Hub entry notifications and Academy answer history.
create table public.hub_usage_events (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('hub_view','playbook_view','academy_view','dashboard_view','practice_reveal','practice_complete')),
  target text not null check (target ~ '^[a-z][a-z0-9-]{0,30}$'),
  source text not null check (source in ('hub','playbook','academy','dashboard')),
  occurred_at timestamptz not null default now(),
  primary key (user_id,id)
);
create index hub_usage_events_occurred_at_idx on public.hub_usage_events(occurred_at desc);
alter table public.hub_usage_events enable row level security;
revoke all on public.hub_usage_events from public, anon, authenticated;
grant select, insert on public.hub_usage_events to service_role;

create function public.hub_usage_rollup(p_days integer)
returns table (user_id uuid, commercial text, kind text, target text, source text, count integer)
-- The service role cannot read auth.users directly. Expose only this bounded aggregate.
language sql stable security definer set search_path = ''
as $$
  select e.user_id, coalesce(nullif(split_part(lower(u.email),'@',1),''),'sin-nombre'),
         e.kind,e.target,e.source,count(*)::integer
  from public.hub_usage_events e join auth.users u on u.id=e.user_id
  where p_days in (7,30,90) and e.occurred_at >= now() - make_interval(days => p_days)
    and lower(u.email) like '%@adere.so'
  group by e.user_id, u.email, e.kind, e.target, e.source
  order by count(*) desc, e.user_id, e.kind, e.target, e.source;
$$;
revoke all on function public.hub_usage_rollup(integer) from public, anon, authenticated;
grant execute on function public.hub_usage_rollup(integer) to service_role;

create table public.hub_usage_configuration (
  singleton boolean primary key default true check(singleton),
  started_at timestamptz not null default now()
);
insert into public.hub_usage_configuration default values;
alter table public.hub_usage_configuration enable row level security;
revoke all on public.hub_usage_configuration from public, anon, authenticated;
grant select on public.hub_usage_configuration to service_role;
