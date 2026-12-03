alter table public.quota_scenarios
 add column deleted_at timestamptz;

grant update (deleted_at) on public.quota_scenarios to service_role;
