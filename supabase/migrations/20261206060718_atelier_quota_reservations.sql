-- Existing call counters and all other AI features retain their meaning.
alter table public.etagia_ai_quota drop constraint etagia_ai_quota_calls_check;
alter table public.etagia_ai_quota add constraint etagia_ai_quota_calls_check check (calls >= 0);
alter table public.etagia_ai_quota
  add column atelier_attempts integer not null default 0,
  add column atelier_pending uuid,
  add column atelier_lease_until timestamptz;
alter table public.etagia_ai_quota
  add constraint etagia_atelier_attempts_check check (atelier_attempts between 0 and 3),
  add constraint etagia_atelier_pending_check check (
    (atelier_pending is null and atelier_lease_until is null)
    or (feature = 'atelier' and calls = 1 and atelier_pending is not null and atelier_lease_until is not null)
  );

-- Serialize reservations per account and UTC day. Keeping calls=1 while
-- pending also protects against pre-update servers still on the legacy RPC.
create function public.etagia_reserve_atelier_quota(p_user uuid)
returns uuid language sql set search_path = '' as $$
  with reserved as (
    insert into public.etagia_ai_quota as q
      (user_id, feature, day, calls, atelier_attempts, atelier_pending, atelier_lease_until)
    values (p_user, 'atelier', (now() at time zone 'UTC')::date, 1, 1, gen_random_uuid(), now() + interval '3 minutes')
    on conflict (user_id, feature, day)
    do update set
      calls = 1,
      atelier_attempts = q.atelier_attempts + 1,
      atelier_pending = excluded.atelier_pending,
      atelier_lease_until = excluded.atelier_lease_until
    where q.atelier_attempts < 3 and
      (q.calls = 0 or (q.atelier_pending is not null and q.atelier_lease_until <= now()))
    returning atelier_pending
  ) select atelier_pending from reserved
$$;

-- Match the reservation, not the current day: a response can cross midnight.
-- Late or duplicate finalization cannot settle a new reservation.
create function public.etagia_finalize_atelier_quota(p_user uuid, p_token uuid, p_success boolean)
returns boolean language sql set search_path = '' as $$
  with settled as (
    update public.etagia_ai_quota
    set calls = case when p_success then 1 else 0 end,
      atelier_pending = null, atelier_lease_until = null
    where user_id = p_user and feature = 'atelier' and atelier_pending = p_token
    returning calls
  ) select exists (select 1 from settled)
$$;
revoke all on function public.etagia_reserve_atelier_quota(uuid) from public, anon, authenticated;
revoke all on function public.etagia_finalize_atelier_quota(uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.etagia_reserve_atelier_quota(uuid) to service_role;
grant execute on function public.etagia_finalize_atelier_quota(uuid,uuid,boolean) to service_role;
