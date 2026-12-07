-- Keep the shared image bucket below the current Supabase Free storage quota.
-- Raise this limit only after the Catalove owner upgrades the storage plan and
-- updates the cap to match its paid capacity and accepted monthly risk.
create table public.catalove_platform_limits (
  limit_key text primary key check (limit_key = 'total_image_bytes'),
  max_bytes bigint not null check (max_bytes > 0),
  updated_at timestamptz not null default now()
);

insert into public.catalove_platform_limits (limit_key, max_bytes)
values ('total_image_bytes', 786432000); -- 750 MiB, leaving roughly 200 MiB headroom on Free.

alter table public.catalove_platform_limits enable row level security;
revoke all on public.catalove_platform_limits from public, anon, authenticated;
grant select, insert, update, delete on public.catalove_platform_limits to service_role;

create or replace function public.reserve_store_image_upload(
  p_store_id uuid,
  p_user_id uuid,
  p_byte_size bigint
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, storage
as $$
declare
  store_plan text;
  max_files integer;
  max_bytes bigint;
  stored_files bigint;
  stored_bytes bigint;
  reserved_files bigint;
  reserved_bytes bigint;
  shared_max_bytes bigint;
  shared_stored_bytes bigint;
  shared_reserved_bytes bigint;
  reservation_id uuid;
begin
  if p_byte_size is null or p_byte_size < 1 or p_byte_size > 2097152 then
    raise exception 'Foto harus maksimal 2 MB';
  end if;
  if not exists (select 1 from public.store_memberships m where m.store_id = p_store_id and m.user_id = p_user_id) then
    raise exception 'Akses toko tidak valid';
  end if;

  -- Serialize reservations across tenants so two simultaneous uploads cannot
  -- both consume the same remaining shared capacity.
  perform pg_advisory_xact_lock(hashtextextended('catalove:global-image-quota', 0));
  perform pg_advisory_xact_lock(hashtextextended(p_store_id::text, 0));
  delete from public.store_media_upload_reservations r
  where r.created_at < now() - interval '20 minutes';

  select l.max_bytes into shared_max_bytes
  from public.catalove_platform_limits l
  where l.limit_key = 'total_image_bytes';
  if shared_max_bytes is null then
    raise exception 'Kuota penyimpanan bersama Catalove belum dikonfigurasi';
  end if;

  select coalesce(sum(case
    when o.metadata->>'size' ~ '^[0-9]{1,18}$' then (o.metadata->>'size')::bigint
    else 0
  end), 0)
  into shared_stored_bytes
  from storage.objects o
  where o.bucket_id = 'catalove-product-images';

  select coalesce(sum(r.byte_size), 0)
  into shared_reserved_bytes
  from public.store_media_upload_reservations r;

  if shared_stored_bytes + shared_reserved_bytes + p_byte_size > shared_max_bytes then
    raise exception 'Kuota penyimpanan bersama Catalove tercapai';
  end if;

  select s.plan into store_plan from public.stores s where s.id = p_store_id;
  if store_plan is null then raise exception 'Toko tidak ditemukan'; end if;
  max_files := case store_plan when 'free' then 50 when 'business' then 250 else 1000 end;
  max_bytes := case store_plan when 'free' then 104857600 when 'business' then 524288000 else 2147483648 end;

  select count(*), coalesce(sum(case when o.metadata->>'size' ~ '^[0-9]{1,18}$' then (o.metadata->>'size')::bigint else 0 end), 0)
  into stored_files, stored_bytes
  from storage.objects o
  where o.bucket_id = 'catalove-product-images'
    and (
      o.name like 'stores/' || p_store_id::text || '/products/%'
      or exists (
        select 1 from public.store_memberships m
        where m.store_id = p_store_id and o.name like 'users/' || m.user_id::text || '/products/%'
      )
    );
  select count(*), coalesce(sum(r.byte_size), 0)
  into reserved_files, reserved_bytes
  from public.store_media_upload_reservations r where r.store_id = p_store_id;
  if stored_files + reserved_files >= max_files or stored_bytes + reserved_bytes + p_byte_size > max_bytes then
    raise exception 'Penyimpanan foto katalog mencapai batas paket';
  end if;

  insert into public.store_media_upload_reservations (store_id, user_id, byte_size)
  values (p_store_id, p_user_id, p_byte_size)
  returning id into reservation_id;
  return reservation_id;
end;
$$;
revoke all on function public.reserve_store_image_upload(uuid, uuid, bigint) from public, anon, authenticated;
grant execute on function public.reserve_store_image_upload(uuid, uuid, bigint) to service_role;
