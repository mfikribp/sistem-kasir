-- T-106 — RPC void_transaction
-- Kontrak: docs/DATABASE.md bagian 4.2

create or replace function public.void_transaction(
  p_transaction_id uuid,
  p_reason         text
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_reason text := btrim(coalesce(p_reason, ''));
  v_trx    public.transactions%rowtype;
  v_rec    record;
  v_after  numeric(12,3);
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'NOT_AUTHENTICATED';
  end if;

  if v_reason = '' then
    raise exception using errcode = 'P0001', message = 'REASON_REQUIRED';
  end if;

  select * into v_trx
  from public.transactions
  where id = p_transaction_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'TRANSACTION_NOT_FOUND';
  end if;

  if v_trx.status = 'voided' then
    raise exception using errcode = 'P0001', message = 'ALREADY_VOIDED';
  end if;

  -- Kembalikan stok berurutan product_id (urutan kunci konsisten dengan checkout).
  -- Barang yang sudah diarsipkan tetap dikembalikan stoknya.
  for v_rec in
    select ti.product_id, sum(ti.qty) as qty
    from public.transaction_items ti
    where ti.transaction_id = v_trx.id
    group by ti.product_id
    order by ti.product_id
  loop
    update public.products
       set stock = stock + v_rec.qty
     where id = v_rec.product_id
    returning stock into v_after;

    insert into public.stock_movements
      (product_id, delta, stock_after, reason, transaction_id, created_by)
    values
      (v_rec.product_id, v_rec.qty, v_after, 'void_return', v_trx.id, v_uid);
  end loop;

  update public.transactions
     set status      = 'voided',
         voided_at   = now(),
         voided_by   = v_uid,
         void_reason = v_reason
   where id = v_trx.id;
end;
$$;

revoke execute on function public.void_transaction(uuid, text) from public, anon;
grant  execute on function public.void_transaction(uuid, text) to authenticated;
