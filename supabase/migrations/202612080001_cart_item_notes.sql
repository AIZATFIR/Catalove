alter table public.order_request_items
  add column if not exists item_notes text check (length(item_notes) <= 300);

create or replace function public.submit_cart_order(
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
  item jsonb;
  product_row public.products%rowtype;
  variant_row public.product_variants%rowtype;
  availability_row public.product_availability%rowtype;
  normalized_items jsonb := '[]'::jsonb;
  current_product_id text;
  variant_id text;
  item_quantity integer;
  item_price numeric(12, 2);
  item_subtotal numeric(12, 2);
  gross_total numeric(12, 2) := 0;
  order_subtotal numeric(12, 2);
  voucher_code text := upper(trim(coalesce(p_voucher_code, '')));
  max_lead_days integer := 0;
  jakarta_today date := (now() at time zone 'Asia/Jakarta')::date;
  requested_order_date date;
  order_id text := 'ord-' || replace(gen_random_uuid()::text, '-', '');
  order_reference text := '#CA-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMM') || '-' || upper(replace(gen_random_uuid()::text, '-', ''));
  order_items_json jsonb := '[]'::jsonb;
  order_json jsonb;
  existing_count integer;
  cart_quantity integer;
  discount_amount numeric(12, 2) := 0;
begin
  if coalesce(length(trim(p_customer_name)), 0) < 2 or length(trim(p_customer_name)) > 60 then
    raise exception 'Nama pelanggan tidak valid';
  end if;
  if coalesce(trim(p_customer_whatsapp), '') !~ '^([+]?[0-9]{10,15})$' then
    raise exception 'Nomor WhatsApp tidak valid';
  end if;
  if p_fulfillment_method is null or p_fulfillment_method not in ('pickup', 'delivery', 'shipping') then
    raise exception 'Metode pengiriman tidak valid';
  end if;
  if p_fulfillment_method <> 'pickup' and coalesce(length(trim(p_delivery_address)), 0) < 5 then
    raise exception 'Alamat pengiriman wajib diisi';
  end if;
  if length(coalesce(p_delivery_address, '')) > 250 or length(coalesce(p_customer_notes, '')) > 300 then
    raise exception 'Detail pesanan melebihi batas yang diizinkan';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Daftar produk tidak valid';
  end if;
  if voucher_code not in ('', 'UMKMBERKAH', 'CATALOVE20', 'HEMAT15', 'HEMAT10', 'DISKON20') then
    raise exception 'Kode voucher tidak valid';
  end if;

  for item in select value from jsonb_array_elements(p_items)
  loop
    if length(coalesce(item->>'notes', '')) > 300 then raise exception 'Catatan item maksimal 300 karakter'; end if;
    current_product_id := item->>'productId';
    variant_id := nullif(item->>'variantId', '');
    item_quantity := (item->>'quantity')::integer;
    if item_quantity is null or item_quantity < 1 or item_quantity > 50 then raise exception 'Jumlah produk tidak valid'; end if;

    select * into product_row from public.products p where p.id = current_product_id and p.is_active;
    if not found then raise exception 'Produk tidak tersedia'; end if;
    item_price := product_row.base_price;
    if variant_id is not null then
      select * into variant_row from public.product_variants
      where product_variants.id = variant_id and product_variants.product_id = current_product_id;
      if not found then raise exception 'Varian produk tidak valid'; end if;
      item_price := variant_row.price;
    end if;
    max_lead_days := greatest(max_lead_days, product_row.minimum_lead_time_days);
    item_subtotal := item_price * item_quantity;
    gross_total := gross_total + item_subtotal;
    normalized_items := normalized_items || jsonb_build_array(jsonb_build_object(
      'product_id', product_row.id,
      'product_name', product_row.name,
      'variant_id', variant_row.id,
      'variant_name', case when variant_id is null then null else variant_row.name end,
      'image_url', nullif(item->>'imageUrl', ''),
      'item_notes', nullif(trim(item->>'notes'), ''),
      'unit_price', item_price,
      'quantity', item_quantity,
      'subtotal', item_subtotal
    ));
    variant_row := null;
  end loop;

  requested_order_date := jakarta_today + max_lead_days;
  for item in select value from jsonb_array_elements(normalized_items)
  loop
    current_product_id := item->>'product_id';
    item_quantity := (item->>'quantity')::integer;
    perform pg_advisory_xact_lock(hashtext(current_product_id), hashtext(requested_order_date::text));
    select * into availability_row from public.product_availability
    where product_availability.product_id = current_product_id
      and availability_date = requested_order_date;
    if found then
      if availability_row.status <> 'available' then raise exception 'Produk tidak tersedia pada tanggal pemesanan'; end if;
      if availability_row.quota is not null then
        select coalesce(sum(i.quantity), 0)::integer into existing_count
        from public.order_request_items i
        join public.order_requests o on o.id = i.order_request_id
        where i.product_id = current_product_id and o.requested_date = requested_order_date and o.status <> 'cancelled';
        select coalesce(sum((value->>'quantity')::integer), 0)::integer into cart_quantity
        from jsonb_array_elements(normalized_items)
        where value->>'product_id' = current_product_id;
        if existing_count + cart_quantity > availability_row.quota then
          raise exception 'Kuota produk pada tanggal pemesanan sudah penuh';
        end if;
      end if;
    end if;
  end loop;

  if voucher_code in ('UMKMBERKAH', 'HEMAT10') then
    discount_amount := round(gross_total * 0.10);
  elsif voucher_code in ('CATALOVE20', 'DISKON20') then
    discount_amount := round(gross_total * 0.20);
  elsif voucher_code = 'HEMAT15' then
    discount_amount := least(gross_total, 15000);
  end if;
  order_subtotal := greatest(0, gross_total - discount_amount);

  insert into public.order_requests (
    id, reference_code, customer_name, customer_whatsapp, requested_date,
    fulfillment_method, delivery_address, customer_notes, subtotal
  ) values (
    order_id, order_reference, trim(p_customer_name), trim(p_customer_whatsapp), requested_order_date,
    p_fulfillment_method, nullif(trim(p_delivery_address), ''), nullif(trim(p_customer_notes), ''), order_subtotal
  );

  for item in select value from jsonb_array_elements(normalized_items)
  loop
    insert into public.order_request_items as inserted (
      order_request_id, product_id, product_variant_id, product_name_snapshot,
      variant_name_snapshot, unit_price_snapshot, quantity, subtotal_snapshot, image_url, item_notes
    ) values (
      order_id, item->>'product_id', nullif(item->>'variant_id', ''), item->>'product_name',
      item->>'variant_name', (item->>'unit_price')::numeric, (item->>'quantity')::integer,
      (item->>'subtotal')::numeric, item->>'image_url', item->>'item_notes'
    ) returning to_jsonb(inserted) into item;
    order_items_json := order_items_json || jsonb_build_array(item);
  end loop;

  select to_jsonb(o) || jsonb_build_object('items', order_items_json)
  into order_json from public.order_requests o where o.id = order_id;
  return order_json;
end;
$$;

revoke all on function public.submit_cart_order(text, text, text, text, text, jsonb, text)
  from public, anon, authenticated;
