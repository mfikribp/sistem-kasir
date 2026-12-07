-- T-102 — Transaksi, item transaksi, pergerakan stok
-- Sumber kontrak: docs/DATABASE.md bagian 2.3-2.5

create table public.transactions (
  id              uuid primary key default gen_random_uuid(),
  trx_no          bigint generated always as identity unique,
  created_at      timestamptz not null default now(),
  cashier_id      uuid not null references public.profiles(id),
  payment_method  text not null check (payment_method in ('cash','non_cash')),
  total           bigint not null check (total >= 0),
  amount_received bigint,
  change_amount   bigint,
  status          text not null default 'completed' check (status in ('completed','voided')),
  voided_at       timestamptz,
  voided_by       uuid references public.profiles(id),
  void_reason     text,
  constraint tx_payment_rule check (
    (payment_method = 'cash'
       and amount_received is not null and change_amount is not null
       and amount_received >= total and change_amount = amount_received - total)
    or
    (payment_method = 'non_cash' and amount_received is null and change_amount is null)
  ),
  constraint tx_void_rule check (
    (status = 'voided') = (
      voided_at is not null
      and voided_by is not null
      and length(btrim(coalesce(void_reason, ''))) > 0
    )
  )
);

create index transactions_created_at on public.transactions (created_at desc);

create table public.transaction_items (
  id             uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete restrict,
  product_id     uuid not null references public.products(id)     on delete restrict,
  product_name   text not null,                                   -- salinan saat transaksi
  unit           text not null,                                   -- salinan saat transaksi
  qty            numeric(12,3) not null check (qty > 0),
  unit_price     bigint not null check (unit_price >= 0),         -- salinan saat transaksi
  subtotal       bigint not null check (subtotal >= 0)
);

create index transaction_items_tx      on public.transaction_items (transaction_id);
create index transaction_items_product on public.transaction_items (product_id);

create table public.stock_movements (
  id             uuid primary key default gen_random_uuid(),
  product_id     uuid not null references public.products(id) on delete restrict,
  delta          numeric(12,3) not null check (delta <> 0),
  stock_after    numeric(12,3) not null check (stock_after >= 0),
  reason         text not null check (reason in
                   ('restock','correction','damaged_lost','sale','void_return','initial_import')),
  note           text,
  transaction_id uuid references public.transactions(id),
  created_by     uuid not null references public.profiles(id) default auth.uid(),
  created_at     timestamptz not null default now()
);

create index stock_movements_product on public.stock_movements (product_id, created_at desc);
