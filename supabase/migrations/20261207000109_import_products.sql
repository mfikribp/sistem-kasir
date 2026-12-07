-- T-107 — RPC import_products
-- Kontrak: docs/DATABASE.md bagian 4.4. Semua-atau-tidak-sama-sekali.
-- "row" pada error = nomor urut elemen di p_rows (mulai 1); klien memetakannya ke baris file.
-- Kode di luar kontrak awal: INVALID_ROWS (bukan array) dan TOO_MANY_ROWS (> 500).

create or replace function public.import_products(p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_row       jsonb;
  v_n         int;
  v_name      text;
  v_unit      text;
  v_sku       text;
  v_price_txt text;
  v_stock_txt text;
  v_price     bigint;
  v_stock     numeric(12,3);
  v_code      text;
  v_errors    jsonb := '[]'::jsonb;
  v_seen      text[] := '{}';
  v_valid     jsonb := '[]'::jsonb;
  v_inserted  int := 0;
  v_pid       uuid;
  v_item      jsonb;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'NOT_AUTHENTICATED';
  end if;

  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception using errcode = 'P0001', message = 'INVALID_ROWS';
  end if;
  if jsonb_array_length(p_rows) > 500 then
    raise exception using errcode = 'P0001', message = 'TOO_MANY_ROWS';
  end if;
  if jsonb_array_length(p_rows) = 0 then
    return jsonb_build_object('inserted', 0);
  end if;

  -- Validasi seluruh baris dulu; satu error pertama per baris.
  v_n := 0;
  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_n := v_n + 1;
    v_code := null;

    v_name      := btrim(coalesce(v_row ->> 'name', ''));
    v_unit      := v_row ->> 'unit';
    v_sku       := nullif(btrim(coalesce(v_row ->> 'sku', '')), '');
    v_price_txt := btrim(coalesce(v_row ->> 'price', ''));
    v_stock_txt := btrim(coalesce(v_row ->> 'stock', '0'));
    if v_stock_txt = '' then v_stock_txt := '0'; end if;
    v_price := null;
    v_stock := null;

    if length(v_name) not between 1 and 200 then
      v_code := 'NAME_REQUIRED';
    elsif v_unit is null or v_unit not in ('pcs', 'meter') then
      v_code := 'INVALID_UNIT';
    elsif v_price_txt !~ '^[0-9]{1,15}$' then
      v_code := 'INVALID_PRICE';
    elsif v_stock_txt !~ '^[0-9]{1,9}(\.[0-9]{1,3})?$' then
      v_code := 'INVALID_STOCK';
    else
      v_price := v_price_txt::bigint;
      v_stock := v_stock_txt::numeric;
      if v_unit = 'pcs' and v_stock <> trunc(v_stock) then
        v_code := 'INVALID_STOCK';
      elsif v_sku is not null and v_sku = any (v_seen) then
        v_code := 'DUPLICATE_SKU_IN_FILE';
      elsif v_sku is not null
            and exists (select 1 from public.products where sku = v_sku) then
        v_code := 'SKU_EXISTS';
      end if;
    end if;

    if v_sku is not null then
      v_seen := v_seen || v_sku;
    end if;

    if v_code is not null then
      v_errors := v_errors || jsonb_build_array(
        jsonb_build_object('row', v_n, 'code', v_code));
    else
      v_valid := v_valid || jsonb_build_array(jsonb_build_object(
        'sku', v_sku, 'name', v_name, 'unit', v_unit,
        'price', v_price, 'stock', v_stock));
    end if;
  end loop;

  if jsonb_array_length(v_errors) > 0 then
    return jsonb_build_object('inserted', 0, 'errors', v_errors);
  end if;

  -- Semua valid: tulis. Balapan SKU dengan pengguna lain ditangkap sebagai SKU_EXISTS.
  begin
    for v_item in select value from jsonb_array_elements(v_valid) loop
      insert into public.products (sku, name, unit, allow_decimal, price, stock)
      values (
        v_item ->> 'sku',
        v_item ->> 'name',
        v_item ->> 'unit',
        (v_item ->> 'unit') = 'meter',
        (v_item ->> 'price')::bigint,
        (v_item ->> 'stock')::numeric
      )
      returning id into v_pid;

      if (v_item ->> 'stock')::numeric > 0 then
        insert into public.stock_movements
          (product_id, delta, stock_after, reason, note, created_by)
        values
          (v_pid, (v_item ->> 'stock')::numeric, (v_item ->> 'stock')::numeric,
           'initial_import', 'Impor CSV', v_uid);
      end if;

      v_inserted := v_inserted + 1;
    end loop;
  exception when unique_violation then
    raise exception using errcode = 'P0001', message = 'SKU_EXISTS';
  end;

  return jsonb_build_object('inserted', v_inserted);
end;
$$;

revoke execute on function public.import_products(jsonb) from public, anon;
grant  execute on function public.import_products(jsonb) to authenticated;
