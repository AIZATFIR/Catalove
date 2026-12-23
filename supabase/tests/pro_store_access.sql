begin;

insert into auth.users (id, email_confirmed_at)
values ('80000000-0000-4000-8000-000000000001', now());
select set_config('request.jwt.claim.sub', '80000000-0000-4000-8000-000000000001', true);

do $$
declare
  owner_id uuid := auth.uid();
  invoice public.pro_invoices%rowtype;
  pro_store_id uuid;
  old_revision timestamptz;
  new_revision timestamptz;
  settings_revision uuid;
  affected integer;
  created_product text;
  saved_variant text;
begin
  begin
    perform public.create_store_for_current_user('Toko Pro', 'toko-pro-pilot');
    raise sqlstate 'P1234' using message = 'Unpaid account could create a store';
  exception when raise_exception then
    assert sqlerrm = 'Aktifkan Catalove Pro untuk membuat katalog';
  end;

  invoice := public.open_pro_invoice(owner_id, 'midtrans_sandbox');
  perform public.settle_pro_invoice(invoice.id, 'midtrans_sandbox', 'sandbox-payment', 47000);
  assert not public.has_active_pro_access(owner_id);

  invoice := public.open_pro_invoice(owner_id, 'midtrans');
  perform public.settle_pro_invoice(invoice.id, 'midtrans', 'production-payment', 47000);
  pro_store_id := (public.create_store_for_current_user('Toko Pro', 'toko-pro-pilot')->>'id')::uuid;
  assert public.store_has_catalog_access(pro_store_id);
  assert (select not public from storage.buckets where id = 'catalove-private-product-images');
  assert not public.is_store_published(pro_store_id);

  update public.stores set status = 'published' where id = pro_store_id;
  assert public.is_store_published(pro_store_id);

  begin
    perform public.create_catalog_product(pro_store_id,'80000000-0000-4000-8000-000000000011','bad-first-product',
      '{"name":"Rusak","base_price":1000,"variants":[{"name":"M","price":-1}]}');
    raise sqlstate 'P1234' using message = 'An invalid product was created';
  exception when check_violation then null;
  end;
  assert not exists (select 1 from public.products where slug='bad-first-product');
  created_product := public.create_catalog_product(pro_store_id,'80000000-0000-4000-8000-000000000012','first-product',
    '{"name":"Produk pertama","base_price":1000,"is_active":true,"tagline":"Koleksi baru","variants":[{"name":"M","price":1000}]}');
  assert public.create_catalog_product(pro_store_id,'80000000-0000-4000-8000-000000000012','duplicate-product',
    '{"name":"Duplikat","base_price":2000}') = created_product;
  assert (select tagline from public.products where id = created_product) = 'Koleksi baru';
  assert not exists (select 1 from public.products where slug='duplicate-product');

  insert into public.products (id, store_id, slug, name, base_price)
  values ('pro-test-product',pro_store_id,'produk-pro','Awal',1000)
  returning updated_at into old_revision;
  assert public.publish_catalog_product(pro_store_id,'pro-test-product',old_revision,
    '{"name":"Versi baru","variants":[{"name":"M","price":1500}],"images":[{"storage_path":"https://example.test/a.jpg"}]}') = 'published';
  assert public.publish_catalog_product(pro_store_id,'pro-test-product',old_revision,
    '{"name":"Edit lama"}') = 'conflict';
  select updated_at into new_revision from public.products where id = 'pro-test-product';
  begin
    perform public.publish_catalog_product(pro_store_id,'pro-test-product',new_revision,
      '{"name":"Gagal","variants":[{"name":"Invalid","price":-1}]}');
    raise sqlstate 'P1234' using message = 'Invalid variant accepted';
  exception when check_violation then null;
  end;
  assert (select name from public.products where id = 'pro-test-product') = 'Versi baru';
  assert (select count(*) from public.product_variants where product_id = 'pro-test-product') = 1;
  assert (select count(*) from public.product_images where product_id = 'pro-test-product') = 1;
  select id into saved_variant from public.product_variants where product_id = 'pro-test-product';
  assert public.publish_catalog_product(pro_store_id,'pro-test-product',new_revision,
    jsonb_build_object('variants',jsonb_build_array(jsonb_build_object('id',saved_variant,'name','Medium','price',2000)))) = 'published';
  assert (select name from public.product_variants where id = saved_variant) = 'Medium';
  assert (select price from public.product_variants where id = saved_variant) = 2000;

  set local role authenticated;
  assert exists (select 1 from public.products where id = 'pro-test-product');
  update public.products set name = 'Direct edit' where id = 'pro-test-product';
  get diagnostics affected = row_count;
  assert affected = 0;
  begin
    insert into public.product_availability (store_id, product_id, availability_date, status)
    values (pro_store_id,'pro-test-product',current_date,'sold_out');
    raise sqlstate 'P1234' using message = 'Browser wrote a paid catalog directly';
  exception when insufficient_privilege then null;
  end;
  reset role;

  select catalog_revision into settings_revision from public.business_settings where store_id = pro_store_id;
  update public.business_settings set store_tagline = 'Versi terbaru'
    where store_id = pro_store_id and catalog_revision = settings_revision;
  get diagnostics affected = row_count;
  assert affected = 1;
  update public.business_settings set store_tagline = 'Versi lama'
    where store_id = pro_store_id and catalog_revision = settings_revision;
  get diagnostics affected = row_count;
  assert affected = 0;

  update public.pro_access_periods
  set starts_at = now() - interval '1 month', ends_at = now()
  where invoice_id = invoice.id;
  assert not public.store_has_catalog_access(pro_store_id);
  assert not public.is_store_published(pro_store_id);
  insert into public.products (id,store_id,slug,name,base_price)
  values ('pro-receipt-product',pro_store_id,'produk-bernota','Produk semula',1000);
  insert into public.order_requests (id,store_id,reference_code,customer_name,customer_whatsapp,requested_date,subtotal)
  values ('pro-receipt',pro_store_id,'PRO-RECEIPT','Pembeli Uji','6281234567890',current_date,1000);
  update public.catalove_platform_controls set enabled = true where control_key = 'public_order_intake';
  insert into public.order_request_items (id,order_request_id,product_id,product_name_snapshot,unit_price_snapshot,quantity,subtotal_snapshot)
  values ('pro-receipt-item','pro-receipt','pro-receipt-product','Produk semula',1000,1,1000);
  insert into storage.objects(bucket_id, name)
  values ('catalove-private-product-images', 'stores/' || pro_store_id || '/products/example.jpg');
  assert not has_function_privilege('authenticated', 'public.purge_expired_pro_catalogs()', 'execute');
  assert public.purge_expired_pro_catalogs() = 1;
  assert public.purge_expired_pro_catalogs() = 0;
  assert not exists (select 1 from public.products where id = 'pro-test-product');
  assert exists (select 1 from public.products where id = 'pro-receipt-product' and not is_active and description = '');
  assert (select product_name_snapshot from public.order_request_items where id = 'pro-receipt-item') = 'Produk semula';
  assert (select status from public.stores where id = pro_store_id) = 'draft';
  assert (select count(*) from public.claim_pro_media_deletions()) = 1;
  assert (select count(*) from public.claim_pro_media_deletions()) = 0;
end;
$$;

rollback;
