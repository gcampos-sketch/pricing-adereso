alter table public.quota_scenarios
  add column name_override text
  check (name_override = btrim(name_override) and char_length(name_override) <= 80);

comment on column public.quota_scenarios.name_override is
  'NULL uses the original snapshot name. An empty string uses the creation-month title.';

revoke update on table public.quota_scenarios from service_role;
grant update (deleted_at, name_override) on table public.quota_scenarios to service_role;
