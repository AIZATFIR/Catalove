alter table public.products
  add column if not exists availability_mode text not null default 'ready';

-- Keep unavailable products visible in published catalogs, but prevent any
-- order RPC from creating an order item for them even if order intake is later
-- enabled or a stale client submits an old cart.
create or replace function public.reject_unavailable_product_order_item()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if exists (
    select 1 from public.products p
    where p.id = new.product_id
      and p.availability_mode = 'unavailable'
  ) then
    raise exception 'Produk sedang tidak tersedia';
  end if;
  return new;
end;
$$;
revoke all on function public.reject_unavailable_product_order_item() from public, anon, authenticated;
drop trigger if exists reject_unavailable_product_order_item_before_insert on public.order_request_items;
create trigger reject_unavailable_product_order_item_before_insert
  before insert on public.order_request_items
  for each row execute function public.reject_unavailable_product_order_item();

update public.products as product
set availability_mode = case
  when coalesce(
    settings.content_config->'product_order_paths'->>product.id,
    settings.content_config->>'workflow_mode'
  ) = 'preorder_calendar' then 'preorder'
  when product.minimum_lead_time_days > 0 then 'made_to_order'
  else 'ready'
end
from public.business_settings as settings
where settings.store_id = product.store_id;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_availability_mode_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_availability_mode_check
      check (availability_mode in ('ready', 'made_to_order', 'preorder', 'unavailable'));
  end if;
end;
$$;

create or replace function public.publish_catalog_product(
  p_store_id uuid,
  p_product_id text,
  p_expected_updated_at timestamptz,
  p_changes jsonb
)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_product public.products%rowtype;
  next_product public.products%rowtype;
begin
  select * into current_product from public.products
  where id = p_product_id and store_id = p_store_id for update;
  if not found then return 'not_found'; end if;
  if not public.store_has_catalog_access(p_store_id) then return 'access_denied'; end if;
  if p_expected_updated_at is not null
    and current_product.updated_at <> p_expected_updated_at then return 'conflict'; end if;

  next_product := jsonb_populate_record(current_product, p_changes);
  if next_product.price_mode = 'quote' then
    next_product.compare_at_price := null;
    next_product.external_checkout_url := null;
  end if;
  if next_product.category_id is not null and not exists (
    select 1 from public.categories
    where id = next_product.category_id and store_id = p_store_id
  ) then return 'invalid_category'; end if;

  update public.products set
    name = next_product.name,
    category_id = next_product.category_id,
    description = next_product.description,
    tagline = next_product.tagline,
    badge = next_product.badge,
    specs = next_product.specs,
    flavor_notes = next_product.flavor_notes,
    base_price = next_product.base_price,
    availability_mode = next_product.availability_mode,
    price_mode = next_product.price_mode,
    compare_at_price = next_product.compare_at_price,
    external_checkout_url = next_product.external_checkout_url,
    minimum_lead_time_days = next_product.minimum_lead_time_days,
    is_active = next_product.is_active,
    is_featured = next_product.is_featured,
    updated_at = greatest(clock_timestamp(), current_product.updated_at + interval '1 microsecond')
  where id = p_product_id and store_id = p_store_id;

  if p_changes ? 'variants' then
    if exists (
      select 1 from jsonb_array_elements(p_changes->'variants') as requested(entry)
      where nullif(entry->>'id', '') is not null
        and not exists (
          select 1 from public.product_variants v where v.id = entry->>'id'
            and v.product_id = p_product_id and v.store_id = p_store_id
        )
    ) or exists (
      select entry->>'id' from jsonb_array_elements(p_changes->'variants') as requested(entry)
      where nullif(entry->>'id', '') is not null
      group by entry->>'id' having count(*) > 1
    ) then raise exception 'Referensi varian tidak valid'; end if;

    delete from public.product_variants v where store_id = p_store_id and product_id = p_product_id
      and not exists (
        select 1 from jsonb_array_elements(p_changes->'variants') as requested(entry)
        where entry->>'id' = v.id
      );

    update public.product_variants v set
      name = entry->>'name',
      price = (entry->>'price')::numeric,
      is_default = coalesce((entry->>'is_default')::boolean, rank = 1),
      display_order = coalesce((entry->>'display_order')::integer, rank::integer)
    from jsonb_array_elements(p_changes->'variants') with ordinality as requested(entry, rank)
    where v.id = entry->>'id' and v.product_id = p_product_id and v.store_id = p_store_id;

    insert into public.product_variants (store_id, product_id, name, price, is_default, display_order)
    select p_store_id, p_product_id, entry->>'name', (entry->>'price')::numeric,
      coalesce((entry->>'is_default')::boolean, rank = 1), coalesce((entry->>'display_order')::integer, rank::integer)
    from jsonb_array_elements(p_changes->'variants') with ordinality as requested(entry, rank)
    where nullif(entry->>'id', '') is null;
  end if;
  if p_changes ? 'images' then
    delete from public.product_images where store_id = p_store_id and product_id = p_product_id;
    insert into public.product_images (store_id, product_id, storage_path, alt_text, is_primary, display_order)
    select p_store_id, p_product_id, entry->>'storage_path', coalesce(entry->>'alt_text', next_product.name),
      coalesce((entry->>'is_primary')::boolean, rank = 1), coalesce((entry->>'display_order')::integer, rank::integer)
    from jsonb_array_elements(p_changes->'images') with ordinality as image(entry, rank);
  end if;
  return 'published';
end;
$$;

revoke all on function public.publish_catalog_product(uuid, text, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.publish_catalog_product(uuid, text, timestamptz, jsonb) to service_role;
