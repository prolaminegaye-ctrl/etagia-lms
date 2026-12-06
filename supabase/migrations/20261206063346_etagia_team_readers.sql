-- Isolated authorization for the read-only EtagIA workspace. Never set profiles.role.
create table public.etagia_team_readers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(trim(email)) and length(email) between 3 and 254),
  name text not null check (length(name) between 1 and 100),
  state text not null default 'pending' check (state in ('pending', 'active', 'revoked')),
  invited_by uuid references auth.users(id) on delete set null,
  invited_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  user_id uuid unique references auth.users(id) on delete cascade,
  accepted_at timestamptz,
  revoked_at timestamptz,
  constraint etagia_team_binding check (
    (state = 'active' and user_id is not null and accepted_at is not null and revoked_at is null)
    or (state = 'pending' and user_id is null and accepted_at is null and revoked_at is null)
    or (state = 'revoked' and user_id is null and revoked_at is not null)
  )
);
alter table public.etagia_team_readers enable row level security;
revoke all on table public.etagia_team_readers from public, anon, authenticated;
grant select, insert, update on table public.etagia_team_readers to service_role;
