create or replace function public.record_payment(
  _invoice_id text,
  _amount numeric,
  _method text default null,
  _sender_name text default null,
  _ref_number text default null,
  _notes text default null
)
returns public.payments
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  invoice_row public.invoices%rowtype;
  inserted_payment public.payments%rowtype;
  new_paid numeric(14,2);
  new_remaining numeric(14,2);
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if _amount is null or _amount <= 0 then
    raise exception 'Payment amount must be greater than zero' using errcode = '22023';
  end if;

  select * into invoice_row
  from public.invoices
  where id = _invoice_id
  for update;

  if not found then
    raise exception 'Invoice not found' using errcode = 'P0002';
  end if;

  new_paid := coalesce(invoice_row.paid_amount, 0) + _amount;
  new_remaining := greatest(0, invoice_row.total_amount - new_paid);

  update public.invoices
  set paid_amount = new_paid,
      remaining_amount = new_remaining,
      status = case
        when new_remaining = 0 then 'Paid'
        when new_paid > 0 then 'Partially Paid'
        else 'Unpaid'
      end
  where id = _invoice_id;

  insert into public.payments (invoice_id, article_id, amount, method, sender_name, ref_number, notes)
  values (_invoice_id, invoice_row.article_id, _amount, _method, _sender_name, _ref_number, _notes)
  returning * into inserted_payment;

  return inserted_payment;
end;
$$;
revoke all on function public.record_payment(text, numeric, text, text, text, text) from public, anon;
grant execute on function public.record_payment(text, numeric, text, text, text, text) to authenticated;