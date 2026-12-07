-- T-104 — RPC adjust_stock
-- Kontrak: docs/DATABASE.md bagian 4.3

create or replace function public.adjust_stock(
  p_product_id uuid,
  p_delta      numeric,
  p_reason     text,
  p_note       text default null
) returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_product public.products%rowtype;
  v_new     numeric(12,3);
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'NOT_AUTHENTICATED';
  end if;

  -- nol, lebih dari 3 desimal, atau di luar jangkauan numeric(12,3)
  if p_delta is null or p_delta = 0 or p_delta <> round(p_delta, 3)
     or abs(p_delta) >= 1000000000 then
    raise exception using errcode = 'P0001', message = 'INVALID_QTY';
  end if;

  if p_reason is null
     or p_reason not in ('restock', 'correction', 'damaged_lost', 'initial_import') then
    raise exception using errcode = 'P0001', message = 'INVALID_REASON';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'PRODUCT_NOT_FOUND';
  end if;

  if not v_product.allow_decimal and p_delta <> trunc(p_delta) then
    raise exception using errcode = 'P0001', message = 'QTY_NOT_INTEGER';
  end if;

  v_new := v_product.stock + p_delta;

  if v_new < 0 then
    raise exception using errcode = 'P0001', message = 'STOCK_NEGATIVE',
      detail = jsonb_build_object('product_id', v_product.id, 'available', v_product.stock)::text;
  end if;

  if v_new >= 1000000000 then
    raise exception using errcode = 'P0001', message = 'INVALID_QTY';
  end if;

  update public.products set stock = v_new where id = v_product.id;

  insert into public.stock_movements (product_id, delta, stock_after, reason, note, created_by)
  values (v_product.id, p_delta, v_new, p_reason, nullif(left(btrim(p_note), 500), ''), v_uid);

  return v_new;
end;
$$;

revoke execute on function public.adjust_stock(uuid, numeric, text, text) from public, anon;
grant  execute on function public.adjust_stock(uuid, numeric, text, text) to authenticated;
