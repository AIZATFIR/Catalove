-- Existing stores keep their prior access. Self-service stores created after
-- this migration retain a stable association with their paying owner.
alter table public.stores add column pro_owner_id uuid references auth.users(id);

create function public.has_active_pro_access(p_owner_id uuid)
returns boolean
language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.pro_access_periods periods
    join public.pro_invoices invoice on invoice.id = periods.invoice_id
    where periods.user_id = p_owner_id and invoice.provider = 'midtrans'
      and periods.starts_at <= statement_timestamp() and periods.ends_at > statement_timestamp()
  );
$$;
revoke all on function public.has_active_pro_access(uuid) from public, anon, authenticated;
grant execute on function public.has_active_pro_access(uuid) to service_role;

create function public.store_has_catalog_access(p_store_id uuid)
returns boolean
language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.stores s where s.id = p_store_id
      and (s.pro_owner_id is null or public.has_active_pro_access(s.pro_owner_id))
  );
$$;
revoke all on function public.store_has_catalog_access(uuid) from public, anon, authenticated;
grant execute on function public.store_has_catalog_access(uuid) to service_role;

create or replace function public.is_store_published(p_store_id uuid)
returns boolean
language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.stores s where s.id = p_store_id and s.status = 'published'
      and public.store_has_catalog_access(s.id)
  );
$$;
grant execute on function public.is_store_published(uuid) to service_role;

alter policy "public reads published stores" on public.stores
  using (public.is_store_published(id));

create or replace function public.create_store_for_current_user(p_store_name text, p_store_slug text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  owner_id uuid := auth.uid();
  new_store public.stores%rowtype;
  normalized_slug text := lower(trim(coalesce(p_store_slug, '')));
  normalized_name text := trim(coalesce(p_store_name, ''));
begin
  if owner_id is null then raise exception 'Silakan masuk untuk membuat katalog'; end if;
  if not exists (
    select 1 from auth.users u
    where u.id = owner_id and u.email_confirmed_at is not null
  ) then
    raise exception 'Verifikasi alamat email sebelum membuat katalog';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 0));
  if not public.has_active_pro_access(owner_id) then
    raise exception 'Aktifkan Catalove Pro untuk membuat katalog';
  end if;
  if length(normalized_name) not between 2 and 60 then raise exception 'Nama toko harus 2–60 karakter'; end if;
  if normalized_slug !~ '^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$' then raise exception 'Alamat katalog tidak valid'; end if;
  if normalized_slug in ('admin', 'api', 's', 'catalog', 'product', 'order', 'about', 'bio', 'contact', 'privacy', 'terms', 'login', 'register') then
    raise exception 'Alamat katalog tidak tersedia';
  end if;

  select st.* into new_store
  from public.store_memberships m
  join public.stores st on st.id = m.store_id
  where m.user_id = owner_id and st.slug = normalized_slug;
  if found then
    return jsonb_build_object('id', new_store.id, 'slug', new_store.slug, 'status', new_store.status);
  end if;
  if exists (select 1 from public.store_memberships m where m.user_id = owner_id) then
    raise exception 'Satu akun dapat memiliki satu katalog. Hubungi Catalove untuk kebutuhan lainnya';
  end if;
  if exists (select 1 from public.stores st where st.slug = normalized_slug) then
    raise exception 'Alamat katalog sudah digunakan';
  end if;

  insert into public.stores (slug, name, status, plan, pro_owner_id)
  values (normalized_slug, normalized_name, 'draft', 'business', owner_id)
  returning * into new_store;
  insert into public.store_memberships (store_id, user_id, role)
  values (new_store.id, owner_id, 'owner');
  insert into public.business_settings (id, store_id, store_name, store_tagline, seller_whatsapp, content_config)
  values (
    true,
    new_store.id,
    normalized_name,
    'Katalog resmi ' || normalized_name,
    '',
    jsonb_build_object(
      'catalove_v3', true,
      'nav_brand_title', normalized_name,
      'nav_cta_text', 'Hubungi Kami',
      'hero_eyebrow', 'Katalog Resmi',
      'hero_title', normalized_name,
      'hero_subtitle', 'Jelajahi produk pilihan kami dan hubungi toko untuk memesan.',
      'hero_primary_cta', 'Hubungi via WhatsApp',
      'story_title', 'Dibuat dengan sepenuh hati',
      'footer_badge', 'Powered by Catalove'
    )
  );
  return jsonb_build_object('id', new_store.id, 'slug', new_store.slug, 'status', new_store.status);
end;
$$;
revoke all on function public.create_store_for_current_user(text, text) from public, anon;
grant execute on function public.create_store_for_current_user(text, text) to authenticated;
