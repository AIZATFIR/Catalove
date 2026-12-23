create table if not exists public.api_rate_limit_windows (
  bucket text not null check (char_length(bucket) between 1 and 96),
  subject_hash text not null check (subject_hash ~ '^[0-9a-f]{64}$'),
  window_number bigint not null,
  hits integer not null check (hits > 0),
  expires_at timestamptz not null,
  primary key (bucket, subject_hash, window_number)
);

create index if not exists api_rate_limit_windows_expiry_idx
  on public.api_rate_limit_windows (expires_at);

alter table public.api_rate_limit_windows enable row level security;
revoke all on table public.api_rate_limit_windows from public, anon, authenticated;

create or replace function public.catalove_consume_api_rate_limit(
  p_bucket text,
  p_subject_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, remaining integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_window_number bigint;
  v_hits integer;
  v_reset_at timestamptz;
  v_now timestamptz := clock_timestamp();
begin
  if p_bucket is null or p_bucket !~ '^[a-z0-9:_-]{1,96}$'
     or p_subject_hash is null or p_subject_hash !~ '^[0-9a-f]{64}$'
     or p_limit is null or p_limit < 1 or p_limit > 1000
     or p_window_seconds is null or p_window_seconds < 10 or p_window_seconds > 3600 then
    raise exception 'Invalid rate limit request';
  end if;

  v_window_number := floor(extract(epoch from v_now) / p_window_seconds)::bigint;
  v_reset_at := to_timestamp((v_window_number + 1) * p_window_seconds);

  insert into public.api_rate_limit_windows as existing
    (bucket, subject_hash, window_number, hits, expires_at)
  values
    (p_bucket, p_subject_hash, v_window_number, 1, v_reset_at + interval '1 day')
  on conflict (bucket, subject_hash, window_number)
  do update set
    hits = existing.hits + 1,
    expires_at = excluded.expires_at
  where existing.hits < p_limit
  returning hits into v_hits;

  delete from public.api_rate_limit_windows
  where bucket = p_bucket
    and subject_hash = p_subject_hash
    and window_number < v_window_number - 1;

  -- A deterministic 1/256 sample performs bounded expiry cleanup without a
  -- shared maintenance-row lock on every request.
  if get_byte(decode(p_subject_hash, 'hex'), 0) = 0 then
    with expired as (
      select bucket, subject_hash, window_number
      from public.api_rate_limit_windows
      where expires_at < v_now
      order by expires_at
      limit 500
    )
    delete from public.api_rate_limit_windows as limits
    using expired
    where limits.bucket = expired.bucket
      and limits.subject_hash = expired.subject_hash
      and limits.window_number = expired.window_number;
  end if;

  return query select
    v_hits is not null,
    case when v_hits is null then 0 else greatest(0, p_limit - v_hits) end,
    v_reset_at;
end;
$$;

revoke all on function public.catalove_consume_api_rate_limit(text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.catalove_consume_api_rate_limit(text, text, integer, integer)
  to service_role;
