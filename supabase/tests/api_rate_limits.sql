begin;

do $$
declare
  v_allowed boolean;
  v_remaining integer;
  v_rejected boolean := false;
begin
  if not (select relrowsecurity
          from pg_class
          where oid = 'public.api_rate_limit_windows'::regclass) then
    raise exception 'Rate-limit counter table must have RLS enabled';
  end if;

  if has_table_privilege('anon', 'public.api_rate_limit_windows', 'SELECT')
     or has_table_privilege('authenticated', 'public.api_rate_limit_windows', 'SELECT') then
    raise exception 'Browser roles must not read the rate-limit counter table';
  end if;

  if has_function_privilege('anon', 'public.catalove_consume_api_rate_limit(text,text,integer,integer)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.catalove_consume_api_rate_limit(text,text,integer,integer)', 'EXECUTE')
     or not has_function_privilege('service_role', 'public.catalove_consume_api_rate_limit(text,text,integer,integer)', 'EXECUTE') then
    raise exception 'Only the server service role may call the rate-limit RPC';
  end if;

  select allowed, remaining into v_allowed, v_remaining
  from public.catalove_consume_api_rate_limit('test:atomic', repeat('a', 64), 2, 3600);
  if not v_allowed or v_remaining <> 1 then
    raise exception 'First rate-limit request should be allowed with one remaining';
  end if;

  select allowed, remaining into v_allowed, v_remaining
  from public.catalove_consume_api_rate_limit('test:atomic', repeat('a', 64), 2, 3600);
  if not v_allowed or v_remaining <> 0 then
    raise exception 'Second rate-limit request should be allowed with no remaining';
  end if;

  select allowed, remaining into v_allowed, v_remaining
  from public.catalove_consume_api_rate_limit('test:atomic', repeat('a', 64), 2, 3600);
  if v_allowed or v_remaining <> 0 then
    raise exception 'Rate-limit request over the cap must be denied';
  end if;

  begin
    perform * from public.catalove_consume_api_rate_limit('bad bucket', repeat('b', 64), 2, 3600);
  exception when others then
    v_rejected := sqlerrm = 'Invalid rate limit request';
  end;
  if not v_rejected then
    raise exception 'Malformed rate-limit input must be rejected';
  end if;
end;
$$;

rollback;
