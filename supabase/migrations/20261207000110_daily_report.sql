-- T-108 — RPC daily_report
-- Kontrak: docs/DATABASE.md bagian 4.5. Security INVOKER (cukup: pengguna login boleh select
-- semua tabel lewat RLS), batas hari Asia/Jakarta memakai rentang agar index terpakai.
-- p_date null dianggap hari ini (WIB).

create or replace function public.daily_report(p_date date)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_date    date := coalesce(p_date, (now() at time zone 'Asia/Jakarta')::date);
  v_from    timestamptz := v_date::timestamp at time zone 'Asia/Jakarta';
  v_to      timestamptz := (v_date + 1)::timestamp at time zone 'Asia/Jakarta';
  v_summary jsonb;
  v_trx     jsonb;
  v_recap   jsonb;
begin
  if auth.uid() is null then
    raise exception using errcode = 'P0001', message = 'NOT_AUTHENTICATED';
  end if;

  select jsonb_build_object(
           'transaction_count', count(*) filter (where t.status = 'completed'),
           'voided_count',      count(*) filter (where t.status = 'voided'),
           'total',             coalesce(sum(t.total) filter (where t.status = 'completed'), 0)::bigint,
           'cash_total',        coalesce(sum(t.total) filter (where t.status = 'completed' and t.payment_method = 'cash'), 0)::bigint,
           'non_cash_total',    coalesce(sum(t.total) filter (where t.status = 'completed' and t.payment_method = 'non_cash'), 0)::bigint
         )
    into v_summary
  from public.transactions t
  where t.created_at >= v_from and t.created_at < v_to;

  select coalesce(jsonb_agg(x.j order by x.created_at, x.trx_no), '[]'::jsonb)
    into v_trx
  from (
    select t.created_at, t.trx_no,
           jsonb_build_object(
             'id',              t.id,
             'trx_no',          t.trx_no,
             'time',            to_char(t.created_at at time zone 'Asia/Jakarta', 'HH24:MI'),
             'cashier_name',    p.display_name,
             'payment_method',  t.payment_method,
             'status',          t.status,
             'total',           t.total,
             'amount_received', t.amount_received,
             'change_amount',   t.change_amount,
             'void_reason',     t.void_reason,
             'items', coalesce((
               select jsonb_agg(jsonb_build_object(
                        'product_name', ti.product_name,
                        'unit',         ti.unit,
                        'qty',          ti.qty,
                        'unit_price',   ti.unit_price,
                        'subtotal',     ti.subtotal)
                      order by ti.product_name, ti.id)
               from public.transaction_items ti
               where ti.transaction_id = t.id
             ), '[]'::jsonb)
           ) as j
    from public.transactions t
    join public.profiles p on p.id = t.cashier_id
    where t.created_at >= v_from and t.created_at < v_to
  ) x;

  -- Rekap hanya transaksi completed (void tidak dihitung)
  select coalesce(jsonb_agg(r.j order by r.product_name), '[]'::jsonb)
    into v_recap
  from (
    select (array_agg(ti.product_name order by t.created_at desc))[1] as product_name,
           jsonb_build_object(
             'product_id',   ti.product_id,
             'product_name', (array_agg(ti.product_name order by t.created_at desc))[1],
             'unit',         (array_agg(ti.unit order by t.created_at desc))[1],
             'qty_total',    sum(ti.qty),
             'revenue',      sum(ti.subtotal)::bigint
           ) as j
    from public.transaction_items ti
    join public.transactions t on t.id = ti.transaction_id
    where t.status = 'completed'
      and t.created_at >= v_from and t.created_at < v_to
    group by ti.product_id
  ) r;

  return jsonb_build_object(
    'date',          to_char(v_date, 'YYYY-MM-DD'),
    'summary',       v_summary,
    'transactions',  v_trx,
    'product_recap', v_recap
  );
end;
$$;

revoke execute on function public.daily_report(date) from public, anon;
grant  execute on function public.daily_report(date) to authenticated;
