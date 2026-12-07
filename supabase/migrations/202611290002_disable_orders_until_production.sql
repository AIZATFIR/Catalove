-- Keep every newly created catalog in preview mode until the Catalove operator
-- explicitly enables public order intake after production hosting and recovery work.
create table public.catalove_platform_controls (
  control_key text primary key check (control_key = 'public_order_intake'),
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.catalove_platform_controls (control_key, enabled)
values ('public_order_intake', false);

alter table public.catalove_platform_controls enable row level security;
revoke all on public.catalove_platform_controls from public, anon, authenticated;
grant select, insert, update, delete on public.catalove_platform_controls to service_role;

create or replace function public.public_order_intake_enabled()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select coalesce((
    select c.enabled
    from public.catalove_platform_controls c
    where c.control_key = 'public_order_intake'
  ), false);
$$;
revoke all on function public.public_order_intake_enabled() from public;
grant execute on function public.public_order_intake_enabled() to anon, authenticated, service_role;

-- Defense in depth: the browser reads the read-only status function before it
-- renders customer fields, while this trigger protects RPCs and direct writes.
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
  if not public.public_order_intake_enabled() then
    raise exception 'Katalog ini belum menerima pesanan online';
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
