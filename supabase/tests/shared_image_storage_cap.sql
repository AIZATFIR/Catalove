-- Run against a disposable database after all Catalove migrations.
begin;

insert into auth.users (id, raw_app_meta_data, email_confirmed_at)
values
  ('21000000-0000-4000-8000-000000000001', '{}'::jsonb, now()),
  ('21000000-0000-4000-8000-000000000002', '{}'::jsonb, now());

insert into public.stores (id, slug, name, status)
values
  ('11000000-0000-4000-8000-000000000001', 'quota-a-test', 'Quota A', 'draft'),
  ('11000000-0000-4000-8000-000000000002', 'quota-b-test', 'Quota B', 'draft');

insert into public.store_memberships (store_id, user_id, role)
values
  ('11000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000001', 'owner'),
  ('11000000-0000-4000-8000-000000000002', '21000000-0000-4000-8000-000000000002', 'owner');

insert into storage.objects (bucket_id, name, metadata)
values (
  'catalove-product-images',
  'stores/11000000-0000-4000-8000-000000000001/products/quota-test.jpg',
  '{"size":"1500000"}'::jsonb
);

do $$
declare
  configured_limit bigint;
  reservation_id uuid;
begin
  if has_table_privilege('anon', 'public.catalove_platform_limits', 'SELECT')
    or has_table_privilege('authenticated', 'public.catalove_platform_limits', 'UPDATE') then
    raise exception 'public users must not read or edit global platform limits';
  end if;

  select max_bytes into configured_limit
  from public.catalove_platform_limits
  where limit_key = 'total_image_bytes';
  if configured_limit is distinct from 786432000 then
    raise exception 'shared preview storage cap must default to 750 MiB';
  end if;

  update public.catalove_platform_limits
  set max_bytes = 1900000
  where limit_key = 'total_image_bytes';

  begin
    perform public.reserve_store_image_upload(
      '11000000-0000-4000-8000-000000000002',
      '21000000-0000-4000-8000-000000000002',
      600000
    );
    raise exception 'uploads across different stores bypassed the shared cap';
  exception when others then
    if sqlerrm = 'uploads across different stores bypassed the shared cap' then raise; end if;
    if sqlerrm <> 'Kuota penyimpanan bersama Catalove tercapai' then raise; end if;
  end;

  reservation_id := public.reserve_store_image_upload(
    '11000000-0000-4000-8000-000000000002',
    '21000000-0000-4000-8000-000000000002',
    300000
  );
  if reservation_id is null then
    raise exception 'upload below the remaining shared capacity was rejected';
  end if;
  perform public.release_store_image_upload(reservation_id, '11000000-0000-4000-8000-000000000002');
end;
$$;

rollback;
