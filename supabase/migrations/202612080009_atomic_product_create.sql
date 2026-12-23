create function public.create_catalog_product(
  p_store_id uuid,
  p_request_id uuid,
  p_slug text,
  p_product jsonb
)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  product_id text := 'prod-' || replace(coalesce(p_request_id, gen_random_uuid())::text, '-', '');
  result text;
begin
  if not public.store_has_catalog_access(p_store_id) then
    raise exception 'Akses katalog tidak aktif';
  end if;

  insert into public.products (id, store_id, slug, name, base_price, is_active)
  values (product_id, p_store_id, p_slug, p_product->>'name', (p_product->>'base_price')::numeric, false)
  on conflict (id) do nothing;
  if not found then
    if exists (select 1 from public.products where id = product_id and store_id = p_store_id) then
      return product_id;
    end if;
    raise exception 'Referensi produk telah digunakan';
  end if;

  result := public.publish_catalog_product(p_store_id, product_id, null, p_product);
  if result <> 'published' then
    raise exception 'Produk belum dapat diterbitkan';
  end if;
  return product_id;
end;
$$;

revoke all on function public.create_catalog_product(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_catalog_product(uuid, uuid, text, jsonb) to service_role;
