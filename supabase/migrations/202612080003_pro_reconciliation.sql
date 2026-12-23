alter table public.pro_invoices
  add column next_check_at timestamptz not null default (now() + interval '2 minutes');

create index pro_invoices_reconcile_idx
  on public.pro_invoices (provider, next_check_at) where paid_at is null;

-- Lease a small batch so overlapping executions do not query the same tagihan.
-- If a worker exits early, the lease expires and another run can retry.
create function public.claim_pro_invoices_for_reconciliation(p_provider text)
returns table (invoice_id uuid)
language sql
security definer
set search_path = pg_catalog, public
as $$
  with due as (
    select id from public.pro_invoices
    where provider = p_provider and paid_at is null
      and next_check_at <= statement_timestamp()
      and expires_at > statement_timestamp() - interval '48 hours'
    order by next_check_at, id
    limit 5
    for update skip locked
  )
  update public.pro_invoices invoice
  set next_check_at = statement_timestamp() + case
    when invoice.expires_at <= statement_timestamp() then interval '1 hour'
    else interval '5 minutes'
  end
  from due where invoice.id = due.id
  returning invoice.id;
$$;

revoke all on function public.claim_pro_invoices_for_reconciliation(text)
  from public, anon, authenticated;
grant execute on function public.claim_pro_invoices_for_reconciliation(text) to service_role;
