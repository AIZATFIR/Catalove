-- Paid catalogs are written by the validated server publication flow.
-- Keep legacy client behavior for existing stores outside subscription billing.
create function public.is_legacy_catalog_member(p_store_id uuid)
returns boolean
language sql stable security definer
set search_path = pg_catalog, public
as $$
  select public.is_store_member(p_store_id) and exists (
    select 1 from public.stores where id = p_store_id and pro_owner_id is null
  );
$$;

revoke all on function public.is_legacy_catalog_member(uuid) from public, anon, authenticated;
grant execute on function public.is_legacy_catalog_member(uuid) to authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'categories', 'products', 'product_variants', 'product_images',
    'product_availability', 'business_settings'
  ] loop
    execute format(
      'create policy "Legacy client insert only" on public.%I as restrictive
       for insert to authenticated with check (public.is_legacy_catalog_member(store_id))',
      table_name
    );
    execute format(
      'create policy "Legacy client update only" on public.%I as restrictive
       for update to authenticated using (public.is_legacy_catalog_member(store_id))
       with check (public.is_legacy_catalog_member(store_id))',
      table_name
    );
    execute format(
      'create policy "Legacy client delete only" on public.%I as restrictive
       for delete to authenticated using (public.is_legacy_catalog_member(store_id))',
      table_name
    );
  end loop;
end;
$$;
