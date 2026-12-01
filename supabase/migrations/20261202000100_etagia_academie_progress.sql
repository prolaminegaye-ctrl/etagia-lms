begin;
create table public.etagia_academie_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  module text not null check (module in (
    'formations/comprendre-ia','formations/collaborer-ia','formations/ingenierie-pedagogique',
    'formations/evaluer-ia','formations/gouvernance-charte','formations/ia-responsable-5h',
    'formations/ia-au-travail','formations/apprendre-avec-ia','formations/enseigner-avec-ia',
    'parcours-ia-2h','masterclass-ia','defi-ia'
  )),
  opened_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, module)
);
alter table public.etagia_academie_progress enable row level security;
revoke all on public.etagia_academie_progress from public, anon, authenticated;
grant select, insert (user_id, module), update (completed_at) on public.etagia_academie_progress to authenticated;
create policy read_own on public.etagia_academie_progress for select to authenticated using ((select auth.uid()) = user_id);
create policy insert_own on public.etagia_academie_progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy update_own on public.etagia_academie_progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
