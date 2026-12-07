-- The public Catalove showcase is sample content, not a merchant's live storefront.
-- Refuse order-item inserts for that store so its public order RPCs cannot retain buyer PII.
create or replace function public.bind_order_item_to_store()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  product_store_id uuid;
  order_store_id uuid;
  has_items boolean;
begin
  select p.store_id into product_store_id from public.products p where p.id = new.product_id;
  if product_store_id is null then raise exception 'Produk tidak tersedia'; end if;
  if product_store_id = '00000000-0000-4000-8000-000000000001'::uuid then
    raise exception 'Katalog contoh tidak menerima pesanan';
  end if;
  if not public.is_store_published(product_store_id) and not public.is_store_member(product_store_id) then
    raise exception 'Produk tidak tersedia';
  end if;

  select o.store_id into order_store_id from public.order_requests o where o.id = new.order_request_id;
  if order_store_id is null then raise exception 'Pesanan tidak ditemukan'; end if;

  select exists (
    select 1 from public.order_request_items i where i.order_request_id = new.order_request_id
  ) into has_items;
  if has_items and order_store_id <> product_store_id then
    raise exception 'Keranjang tidak boleh memuat produk dari toko berbeda';
  end if;

  if not has_items then
    update public.order_requests set store_id = product_store_id where id = new.order_request_id;
  end if;
  new.store_id := product_store_id;
  return new;
end;
$$;
