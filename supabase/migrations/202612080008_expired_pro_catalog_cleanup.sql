alter table public.stores add column pro_catalog_purged_at timestamptz;

create table public.pro_media_deletions (
  storage_path text primary key,
  next_attempt_at timestamptz not null default now()
);

alter table public.pro_media_deletions enable row level security;
revoke all on public.pro_media_deletions from public, anon, authenticated;
grant select, delete on public.pro_media_deletions to service_role;

create function public.purge_expired_pro_catalogs()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public, storage
as $$
declare
  candidate record;
  removed integer := 0;
begin
  for candidate in
    select s.id, s.pro_owner_id
    from public.stores s
    where s.pro_owner_id is not null
      and not public.has_active_pro_access(s.pro_owner_id)
      and exists (
        select 1 from public.pro_access_periods periods
        join public.pro_invoices invoices on invoices.id = periods.invoice_id
        where periods.user_id = s.pro_owner_id and invoices.provider = 'midtrans'
          and periods.ends_at <= statement_timestamp()
          and (s.pro_catalog_purged_at is null or periods.ends_at > s.pro_catalog_purged_at)
      )
    order by s.id limit 5
  loop
    -- If settlement is already in progress, retry this store next run.
    if not pg_try_advisory_xact_lock(hashtextextended('catalove-pro:' || candidate.pro_owner_id::text, 0)) then
      continue;
    end if;
    if public.has_active_pro_access(candidate.pro_owner_id) then continue; end if;
    update public.stores set status = 'draft', pro_catalog_purged_at = statement_timestamp()
    where id = candidate.id and pro_owner_id = candidate.pro_owner_id
      and exists (
        select 1 from public.pro_access_periods periods
        join public.pro_invoices invoices on invoices.id = periods.invoice_id
        where periods.user_id = candidate.pro_owner_id and invoices.provider = 'midtrans'
          and periods.ends_at <= statement_timestamp()
          and (pro_catalog_purged_at is null or periods.ends_at > pro_catalog_purged_at)
      );
    if not found then continue; end if;

    -- Queue object removal through Storage API, never DELETE the storage metadata directly.
    insert into public.pro_media_deletions (storage_path)
    select name from storage.objects
    where bucket_id = 'catalove-private-product-images'
      and name like 'stores/' || candidate.id::text || '/products/%'
    on conflict do nothing;

    delete from public.product_images where store_id = candidate.id;
    delete from public.product_variants where store_id = candidate.id;
    delete from public.product_availability where store_id = candidate.id;
    delete from public.products p where p.store_id = candidate.id
      and not exists (select 1 from public.order_request_items i where i.product_id = p.id);
    -- Keep only reference rows required by existing receipts, with no live catalog details.
    update public.products set name = 'Produk diarsipkan', description = '', tagline = null, badge = null,
      specs = '[]'::jsonb, flavor_notes = '[]'::jsonb, base_price = 0, compare_at_price = null,
      external_checkout_url = null, category_id = null, is_active = false, is_featured = false
    where store_id = candidate.id;
    delete from public.categories where store_id = candidate.id;
    delete from public.business_settings where store_id = candidate.id;
    insert into public.business_settings (id,store_id,store_name,seller_whatsapp)
    select true,id,name,'' from public.stores where id = candidate.id;
    removed := removed + 1;
  end loop;
  return removed;
end;
$$;

create function public.claim_pro_media_deletions()
returns table (storage_path text)
language sql
security definer
set search_path = pg_catalog, public
as $$
  with due as (
    select entry.storage_path from public.pro_media_deletions entry
    where next_attempt_at <= statement_timestamp()
    order by next_attempt_at, entry.storage_path limit 30
    for update skip locked
  )
  update public.pro_media_deletions entry
  set next_attempt_at = statement_timestamp() + interval '10 minutes'
  from due where entry.storage_path = due.storage_path
  returning entry.storage_path;
$$;

revoke all on function public.purge_expired_pro_catalogs() from public, anon, authenticated;
revoke all on function public.claim_pro_media_deletions() from public, anon, authenticated;
grant execute on function public.purge_expired_pro_catalogs() to service_role;
grant execute on function public.claim_pro_media_deletions() to service_role;
