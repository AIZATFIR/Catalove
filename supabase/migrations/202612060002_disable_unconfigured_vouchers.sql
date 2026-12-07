-- No merchant-managed voucher configuration exists yet. Reject voucher codes
-- at the tenant RPC boundary instead of honoring the old global demo codes.
create or replace function public.submit_cart_order_for_store(
  p_store_slug text,
  p_customer_name text,
  p_customer_whatsapp text,
  p_fulfillment_method text,
  p_delivery_address text,
  p_customer_notes text,
  p_items jsonb,
  p_voucher_code text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  target_store_id uuid;
  invalid_product_count bigint;
  max_lead_days integer;
  requested_order_date date;
  current_product_id text;
begin
  if nullif(btrim(coalesce(p_voucher_code, '')), '') is not null then
    raise exception 'Voucher belum tersedia di katalog ini';
  end if;

  select s.id into target_store_id from public.stores s
  where s.slug = p_store_slug and s.status = 'published';
  if target_store_id is null then raise exception 'Katalog tidak tersedia'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Daftar produk tidak valid';
  end if;

  select count(*) into invalid_product_count
  from jsonb_array_elements(p_items) as entries(item)
  left join public.products p
    on p.id = entries.item->>'productId' and p.store_id = target_store_id and p.is_active
  where p.id is null;
  if invalid_product_count > 0 then raise exception 'Produk tidak tersedia di katalog ini'; end if;

  select coalesce(max(p.minimum_lead_time_days), 0) into max_lead_days
  from jsonb_array_elements(p_items) as entries(item)
  join public.products p on p.id = entries.item->>'productId' and p.store_id = target_store_id;
  requested_order_date := (now() at time zone 'Asia/Jakarta')::date + max_lead_days;

  -- Match the legacy RPC's availability locks, but take them in a stable order
  -- so simultaneous carts with reversed item order cannot deadlock each other.
  for current_product_id in
    select distinct entries.item->>'productId'
    from jsonb_array_elements(p_items) as entries(item)
    order by 1
  loop
    perform pg_advisory_xact_lock(hashtext(current_product_id), hashtext(requested_order_date::text));
  end loop;

  return public.submit_cart_order(
    p_customer_name, p_customer_whatsapp, p_fulfillment_method,
    p_delivery_address, p_customer_notes, p_items, null
  );
end;
$$;

revoke all on function public.submit_cart_order_for_store(text, text, text, text, text, text, jsonb, text)
  from public, anon, authenticated;
grant execute on function public.submit_cart_order_for_store(text, text, text, text, text, text, jsonb, text)
  to service_role;
