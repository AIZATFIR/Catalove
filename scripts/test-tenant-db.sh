#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
container_name="catalove-db-test-$$"
container_password="catalove-test-only"
temp_dir="$(mktemp -d)"

cleanup() {
  rm -rf "$temp_dir"
  docker rm --force "$container_name" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker run --detach --rm \
  --name "$container_name" \
  --env "POSTGRES_PASSWORD=$container_password" \
  --env "PGTZ=Asia/Jakarta" \
  --publish 127.0.0.1::5432 \
  postgres:17-alpine >/dev/null

ready=false
for attempt in $(seq 1 60); do
  if docker exec "$container_name" pg_isready -U postgres >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 1
done
if [[ "$ready" != true ]]; then
  docker logs "$container_name"
  echo "PostgreSQL test container did not become ready." >&2
  exit 1
fi
sleep 1

docker exec -i "$container_name" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema extensions;
create schema auth;
create table auth.users (
  id uuid primary key,
  raw_app_meta_data jsonb not null default '{}'::jsonb,
  email_confirmed_at timestamptz
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create schema storage;
create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table storage.objects (
  bucket_id text not null references storage.buckets(id),
  name text not null,
  metadata jsonb not null default '{}'::jsonb,
  primary key (bucket_id, name)
);
grant usage on schema public, auth, storage, extensions to anon, authenticated, service_role;
grant select on auth.users to anon, authenticated, service_role;
grant all on storage.buckets, storage.objects to anon, authenticated, service_role;
SQL

{
  cat "$repo_root/supabase/migrations/202610290001_catalove_core.sql"
  cat "$repo_root/supabase/migrations/202611250001_catalog_image_limits.sql"
  cat "$repo_root/supabase/tests/store_migration_seed.sql"
  cat "$repo_root/supabase/migrations/202611260001_store_tenants.sql"
  cat "$repo_root/supabase/migrations/202611260002_seed_catalove_demo_catalog.sql"
  cat "$repo_root/supabase/migrations/202611270001_unbranded_demo_fragrance.sql"
  cat "$repo_root/supabase/migrations/202611280001_external_checkout_links.sql"
  cat "$repo_root/supabase/migrations/202611290001_disable_showcase_orders.sql"
  cat "$repo_root/supabase/migrations/202611290002_disable_orders_until_production.sql"
  cat "$repo_root/supabase/migrations/202611290003_shared_image_storage_cap.sql"
  cat "$repo_root/supabase/migrations/202611290004_server_only_order_rpc.sql"
  cat "$repo_root/supabase/migrations/202612060001_polish_catalove_demo_catalog.sql"
  cat "$repo_root/supabase/migrations/202612060002_disable_unconfigured_vouchers.sql"
  cat "$repo_root/supabase/tests/store_migration_backfill_assertions.sql"
  cat "$repo_root/supabase/tests/store_demo_catalog_assertions.sql"
  cat "$repo_root/supabase/tests/shared_image_storage_cap.sql"
} | docker exec -i "$container_name" psql -U postgres -v ON_ERROR_STOP=1

concurrent_user_id="40000000-0000-4000-8000-000000000001"
docker exec "$container_name" psql -U postgres -v ON_ERROR_STOP=1 -c \
  "insert into auth.users (id, raw_app_meta_data, email_confirmed_at) values ('$concurrent_user_id', '{}'::jsonb, now())"

# Hold the same per-user lock before racing two independent signup connections.
docker exec "$container_name" psql -U postgres -v ON_ERROR_STOP=1 -c \
  "begin; select pg_advisory_xact_lock(hashtextextended('$concurrent_user_id', 0)); select pg_sleep(2); commit" \
  >/dev/null &
locker_pid=$!

lock_ready=false
for attempt in $(seq 1 30); do
  active_locks="$(docker exec "$container_name" psql -U postgres -Atc \
    "select count(*) from pg_locks where locktype = 'advisory' and granted and pid <> pg_backend_pid()")"
  if [[ "$active_locks" == 1 ]]; then
    lock_ready=true
    break
  fi
  sleep 0.1
done
if [[ "$lock_ready" != true ]]; then
  echo "Could not establish the test signup lock." >&2
  exit 1
fi

docker exec "$container_name" psql -U postgres -v ON_ERROR_STOP=1 -Atc \
  "set request.jwt.claim.sub = '$concurrent_user_id'; select public.create_store_for_current_user('Concurrent A', 'concurrent-a')" \
  >"$temp_dir/signup-a.log" 2>&1 &
signup_a_pid=$!
docker exec "$container_name" psql -U postgres -v ON_ERROR_STOP=1 -Atc \
  "set request.jwt.claim.sub = '$concurrent_user_id'; select public.create_store_for_current_user('Concurrent B', 'concurrent-b')" \
  >"$temp_dir/signup-b.log" 2>&1 &
signup_b_pid=$!

wait "$locker_pid"
signup_a_status=0
signup_b_status=0
wait "$signup_a_pid" || signup_a_status=$?
wait "$signup_b_pid" || signup_b_status=$?

if [[ "$signup_a_status" -eq "$signup_b_status" ]]; then
  cat "$temp_dir/signup-a.log" "$temp_dir/signup-b.log"
  echo "Concurrent signup must create exactly one catalog." >&2
  exit 1
fi
if ! grep -Eq "Satu akun dapat memiliki satu katalog gratis" "$temp_dir/signup-a.log" "$temp_dir/signup-b.log"; then
  cat "$temp_dir/signup-a.log" "$temp_dir/signup-b.log"
  echo "The losing concurrent signup did not receive the one-store limit." >&2
  exit 1
fi

echo "✅ Catalove migrations, demo catalog, legacy backfill, RLS, quotas, tenant order checks, and concurrent signup guard passed."

{
  cat "$repo_root/supabase/migrations/202612080001_cart_item_notes.sql"
  cat "$repo_root/supabase/migrations/202612080002_pro_billing.sql"
  cat "$repo_root/supabase/migrations/202612080003_pro_reconciliation.sql"
  cat "$repo_root/supabase/migrations/202612080004_pro_store_access.sql"
  cat "$repo_root/supabase/migrations/202612080005_atomic_product_publish.sql"
  cat "$repo_root/supabase/migrations/202612080006_catalog_settings_revision.sql"
  cat "$repo_root/supabase/migrations/202612080007_private_pro_media.sql"
  cat "$repo_root/supabase/migrations/202612080008_expired_pro_catalog_cleanup.sql"
  cat "$repo_root/supabase/migrations/202612080009_atomic_product_create.sql"
  cat "$repo_root/supabase/migrations/202612080010_preserve_catalog_variants.sql"
  cat "$repo_root/supabase/migrations/202612080011_pro_catalog_write_policies.sql"
  cat "$repo_root/supabase/migrations/202612230001_product_price_modes.sql"
  cat "$repo_root/supabase/migrations/202612230002_product_availability_modes.sql"
  cat "$repo_root/supabase/migrations/202612290001_api_rate_limits.sql"
  cat "$repo_root/supabase/tests/store_isolation.sql"
  cat "$repo_root/supabase/tests/pro_store_access.sql"
  cat "$repo_root/supabase/tests/api_rate_limits.sql"
} | docker exec -i "$container_name" psql -U postgres -v ON_ERROR_STOP=1
