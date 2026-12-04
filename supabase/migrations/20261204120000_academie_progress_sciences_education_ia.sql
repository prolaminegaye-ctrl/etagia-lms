begin;
alter table public.etagia_academie_progress drop constraint etagia_academie_progress_module_check;
alter table public.etagia_academie_progress add constraint etagia_academie_progress_module_check check (module in (
  'formations/comprendre-ia','formations/collaborer-ia','formations/ingenierie-pedagogique',
  'formations/evaluer-ia','formations/gouvernance-charte','formations/ia-responsable-5h',
  'formations/ia-au-travail','formations/apprendre-avec-ia','formations/enseigner-avec-ia',
  'parcours-ia-2h','masterclass-ia','defi-ia','sciences-education-ia'
));
commit;
