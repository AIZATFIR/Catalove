alter table public.business_settings
  add column catalog_revision uuid not null default gen_random_uuid();

create function public.bump_catalog_settings_revision()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.catalog_revision := gen_random_uuid();
  return new;
end;
$$;

create trigger business_settings_catalog_revision
before update on public.business_settings
for each row execute function public.bump_catalog_settings_revision();
