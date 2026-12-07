-- T-105 — RPC checkout  (WAJIB 2 REVIEWER)
-- Kontrak: docs/DATABASE.md bagian 4.1. Seluruh langkah satu transaksi SQL.

create or replace function public.checkout(
  p_items           jsonb,
  p_payment_method  text,
  p_amount_received bigint default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_elem    jsonb;
  v_pid     uuid;
  v_qty     numeric;
  v_key     text;
  v_merged  jsonb := '{}'::jsonb;   -- { "<product_id>": qty_total }
  v_ids     uuid[];
  v_lines   jsonb := '[]'::jsonb;
  v_rec     record;
  v_need    numeric;
  v_sub     bigint;
  v_total   bigint := 0;
  v_change  bigint;
  v_trx_id  uuid;
  v_trx_no  bigint;
  v_created timestamptz;
begin
  -- 1. login dan keranjang
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'NOT_AUTHENTICATED';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception using errcode = 'P0001', message = 'EMPTY_CART';
  end if;

  -- 2. baca tiap baris, validasi bentuk, gabungkan product_id yang sama
  for v_elem in select value from jsonb_array_elements(p_items) loop
    begin
      v_pid := (v_elem ->> 'product_id')::uuid;
    exception when others then
      v_pid := null;
    end;
    if v_pid is null then
      raise exception using errcode = 'P0001', message = 'PRODUCT_NOT_FOUND';
    end if;

    begin
      v_qty := (v_elem ->> 'qty')::numeric;
    exception when others then
      v_qty := null;
    end;
    -- > 0, maksimal 3 desimal (NaN/Infinity ikut tertolak oleh batas atas)
    if v_qty is null or v_qty <= 0 or v_qty <> round(v_qty, 3) or v_qty >= 1000000000 then
      raise exception using errcode = 'P0001', message = 'INVALID_QTY';
    end if;

    v_key := v_pid::text;
    v_merged := jsonb_set(
      v_merged, array[v_key],
      to_jsonb(coalesce((v_merged ->> v_key)::numeric, 0) + v_qty)
    );
  end loop;

  select array_agg(k.key::uuid order by k.key::uuid)
    into v_ids
  from jsonb_object_keys(v_merged) as k(key);

  if (select count(*) from public.products where id = any (v_ids)) <> cardinality(v_ids) then
    raise exception using errcode = 'P0001', message = 'PRODUCT_NOT_FOUND';
  end if;

  -- 3-5. kunci baris barang berurutan id (cegah deadlock), validasi, hitung
  for v_rec in
    select id, name, unit, price, stock, allow_decimal, is_active
    from public.products
    where id = any (v_ids)
    order by id
    for update
  loop
    v_need := (v_merged ->> (v_rec.id::text))::numeric;

    if not v_rec.is_active then
      raise exception using errcode = 'P0001', message = 'PRODUCT_INACTIVE';
    end if;

    if not v_rec.allow_decimal and v_need <> trunc(v_need) then
      raise exception using errcode = 'P0001', message = 'QTY_NOT_INTEGER';
    end if;

    if v_need > v_rec.stock then
      raise exception using errcode = 'P0001', message = 'INSUFFICIENT_STOCK',
        detail = jsonb_build_object('product_id', v_rec.id, 'available', v_rec.stock)::text;
    end if;

    -- BR-01: bulat ke rupiah terdekat, setengah ke atas (round numeric = half away from zero)
    v_sub   := round(v_rec.price * v_need)::bigint;
    v_total := v_total + v_sub;

    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'product_id',  v_rec.id,
      'name',        v_rec.name,
      'unit',        v_rec.unit,
      'qty',         v_need,
      'price',       v_rec.price,
      'subtotal',    v_sub,
      'stock_after', v_rec.stock - v_need
    ));
  end loop;

  -- 6. validasi pembayaran
  if p_payment_method is null or p_payment_method not in ('cash', 'non_cash') then
    raise exception using errcode = 'P0001', message = 'INVALID_PAYMENT_METHOD';
  end if;

  if p_payment_method = 'cash' then
    if p_amount_received is null then
      raise exception using errcode = 'P0001', message = 'AMOUNT_REQUIRED';
    end if;
    if p_amount_received < v_total then
      raise exception using errcode = 'P0001', message = 'AMOUNT_TOO_LOW',
        detail = jsonb_build_object('total', v_total)::text;
    end if;
    v_change := p_amount_received - v_total;
  else
    if p_amount_received is not null then
      raise exception using errcode = 'P0001', message = 'INVALID_PAYMENT';
    end if;
    v_change := null;
  end if;

  -- 7. simpan transaksi, item, pergerakan stok, lalu kurangi stok
  insert into public.transactions
    (cashier_id, payment_method, total, amount_received, change_amount)
  values
    (v_uid, p_payment_method, v_total,
     case when p_payment_method = 'cash' then p_amount_received end,
     v_change)
  returning id, trx_no, created_at into v_trx_id, v_trx_no, v_created;

  insert into public.transaction_items
    (transaction_id, product_id, product_name, unit, qty, unit_price, subtotal)
  select v_trx_id,
         (l ->> 'product_id')::uuid,
         l ->> 'name',
         l ->> 'unit',
         (l ->> 'qty')::numeric,
         (l ->> 'price')::bigint,
         (l ->> 'subtotal')::bigint
  from jsonb_array_elements(v_lines) as l;

  insert into public.stock_movements
    (product_id, delta, stock_after, reason, transaction_id, created_by)
  select (l ->> 'product_id')::uuid,
         -((l ->> 'qty')::numeric),
         (l ->> 'stock_after')::numeric,
         'sale', v_trx_id, v_uid
  from jsonb_array_elements(v_lines) as l;

  update public.products p
     set stock = p.stock - x.qty
  from (
    select (l ->> 'product_id')::uuid as pid, (l ->> 'qty')::numeric as qty
    from jsonb_array_elements(v_lines) as l
  ) x
  where p.id = x.pid;

  -- 8. ringkasan
  return jsonb_build_object(
    'transaction_id',  v_trx_id,
    'trx_no',          v_trx_no,
    'created_at',      v_created,
    'total',           v_total,
    'amount_received', case when p_payment_method = 'cash' then p_amount_received end,
    'change_amount',   v_change
  );
end;
$$;

revoke execute on function public.checkout(jsonb, text, bigint) from public, anon;
grant  execute on function public.checkout(jsonb, text, bigint) to authenticated;
