create table public.hub_case_feedback (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  review_state text not null default 'pending',
  claim_id uuid,
  claimed_at timestamptz,
  reviewed_at timestamptz,
  linear_issue_id text,
  constraint hub_case_feedback_review_state check (
    (review_state = 'pending' and claim_id is null and claimed_at is null
      and reviewed_at is null and linear_issue_id is null) or
    (review_state = 'claimed' and claim_id is not null and claimed_at is not null
      and reviewed_at is null and linear_issue_id is null) or
    (review_state = 'reviewed' and reviewed_at is not null
      and (linear_issue_id is null or (claim_id is not null and claimed_at is not null)))
  )
);

alter table public.hub_case_feedback enable row level security;
revoke all on public.hub_case_feedback from public, anon, authenticated, service_role;
grant select, insert on public.hub_case_feedback to service_role;

create index hub_case_feedback_owner_idx
  on public.hub_case_feedback (user_id, created_at desc, id desc);
create index hub_case_feedback_review_idx
  on public.hub_case_feedback (review_state, created_at, id)
  where review_state <> 'reviewed';
