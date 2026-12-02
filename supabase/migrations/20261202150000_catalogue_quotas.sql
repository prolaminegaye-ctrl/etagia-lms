create table public.etagia_catalogue_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  requested_at timestamptz not null default now()
);
alter table public.etagia_catalogue_access enable row level security;
revoke all on public.etagia_catalogue_access from public, anon, authenticated;
grant select, insert, update on public.etagia_catalogue_access to service_role;

create table public.etagia_ai_quota (
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null,
  day date not null,
  calls integer not null check (calls > 0),
  primary key (user_id, feature, day)
);
alter table public.etagia_ai_quota enable row level security;
revoke all on public.etagia_ai_quota from public, anon, authenticated;
grant select, insert, update on public.etagia_ai_quota to service_role;

create function public.etagia_consume_ai_quota(p_user uuid, p_feature text, p_limit integer)
returns boolean language sql set search_path = '' as $$
  with reserved as (
    insert into public.etagia_ai_quota as quota (user_id, feature, day, calls)
    values (p_user, p_feature, (now() at time zone 'UTC')::date, 1)
    on conflict (user_id, feature, day)
    do update set calls = quota.calls + 1
    where quota.calls < p_limit
    returning calls
  )
  select exists (select 1 from reserved)
$$;
revoke all on function public.etagia_consume_ai_quota(uuid,text,integer) from public, anon, authenticated;
grant execute on function public.etagia_consume_ai_quota(uuid,text,integer) to service_role;
