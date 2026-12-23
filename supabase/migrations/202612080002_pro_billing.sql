-- Pro service billing is independent of buyer orders and legacy store plans.
create table public.pro_invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  amount_idr integer not null default 47000 check (amount_idr = 47000),
  provider text not null check (provider ~ '^[a-z][a-z0-9_-]{1,31}$'),
  provider_transaction_id text check (length(provider_transaction_id) between 1 and 160),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  paid_at timestamptz,
  check (expires_at > created_at),
  check (paid_at is null or provider_transaction_id is not null),
  unique (provider, provider_transaction_id)
);

create index pro_invoices_user_created_idx on public.pro_invoices (user_id, created_at desc);

create table public.pro_access_periods (
  invoice_id uuid primary key references public.pro_invoices(id),
  user_id uuid not null references auth.users(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at)
);

create index pro_access_periods_user_end_idx on public.pro_access_periods (user_id, ends_at desc);

alter table public.pro_invoices enable row level security;
alter table public.pro_access_periods enable row level security;

revoke all on public.pro_invoices, public.pro_access_periods from public, anon, authenticated;
grant select, insert on public.pro_invoices to service_role;
grant select on public.pro_access_periods to service_role;

-- Called by the trusted server only after verifying the provider's payment status.
-- Settlement details are checked again against the stored invoice.
create function public.settle_pro_invoice(
  p_invoice_id uuid,
  p_provider text,
  p_transaction_id text,
  p_amount_idr integer
)
returns public.pro_access_periods
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  invoice public.pro_invoices%rowtype;
  access_period public.pro_access_periods%rowtype;
  access_start timestamptz;
begin
  select * into invoice
  from public.pro_invoices where id = p_invoice_id for update;

  if not found
    or p_provider is distinct from invoice.provider
    or p_amount_idr is distinct from invoice.amount_idr
    or p_transaction_id is null
    or length(trim(p_transaction_id)) not between 1 and 160
    or p_transaction_id <> trim(p_transaction_id)
  then
    raise exception 'Pembayaran tidak cocok dengan tagihan';
  end if;

  if invoice.provider_transaction_id is not null
    and invoice.provider_transaction_id <> p_transaction_id
  then
    raise exception 'Referensi pembayaran berbeda';
  end if;

  select * into access_period from public.pro_access_periods where invoice_id = invoice.id;
  if found then return access_period; end if;

  -- Serialize separate renewals for the same account.
  perform pg_advisory_xact_lock(hashtextextended('catalove-pro:' || invoice.user_id::text, 0));
  select greatest(statement_timestamp(), max(ends_at)) into access_start
  from public.pro_access_periods periods
  join public.pro_invoices paid_invoice on paid_invoice.id = periods.invoice_id
  where periods.user_id = invoice.user_id and paid_invoice.provider = invoice.provider;

  update public.pro_invoices
  set paid_at = statement_timestamp(), provider_transaction_id = p_transaction_id
  where id = invoice.id;

  insert into public.pro_access_periods (invoice_id, user_id, starts_at, ends_at)
  values (
    invoice.id, invoice.user_id, access_start,
    ((access_start at time zone 'Asia/Jakarta') + interval '1 month') at time zone 'Asia/Jakarta'
  )
  returning * into access_period;

  return access_period;
end;
$$;

revoke all on function public.settle_pro_invoice(uuid, text, text, integer) from public, anon, authenticated;
grant execute on function public.settle_pro_invoice(uuid, text, text, integer) to service_role;

create function public.open_pro_invoice(p_user_id uuid, p_provider text)
returns public.pro_invoices
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  invoice public.pro_invoices%rowtype;
begin
  if p_provider is null or p_provider not in ('midtrans', 'midtrans_sandbox')
    or not exists (select 1 from auth.users where id = p_user_id and email_confirmed_at is not null)
  then
    raise exception 'Akun atau metode pembayaran tidak valid';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('catalove-pro-invoice:' || p_user_id::text, 0));
  select * into invoice from public.pro_invoices
  where user_id = p_user_id and provider = p_provider and paid_at is null
    and expires_at > statement_timestamp()
  order by created_at desc limit 1;
  if found then return invoice; end if;

  insert into public.pro_invoices (user_id, provider, expires_at)
  values (p_user_id, p_provider, statement_timestamp() + interval '1 hour')
  returning * into invoice;
  return invoice;
end;
$$;

revoke all on function public.open_pro_invoice(uuid, text) from public, anon, authenticated;
grant execute on function public.open_pro_invoice(uuid, text) to service_role;
