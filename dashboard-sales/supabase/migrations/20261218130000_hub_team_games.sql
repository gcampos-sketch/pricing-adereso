create table public.hub_team_games (
  season text primary key check (season ~ '^20[0-9]{2}-Q[1-4]$'),
  revision integer not null check (revision > 0),
  state jsonb not null check (jsonb_typeof(state) = 'object')
);
alter table public.hub_team_games enable row level security;
revoke all on table public.hub_team_games from public, anon, authenticated;
grant select, insert, update on table public.hub_team_games to service_role;
comment on table public.hub_team_games is 'Private quarterly team games state. Server-only access; revision compare-and-swap freezes all answers atomically.';
