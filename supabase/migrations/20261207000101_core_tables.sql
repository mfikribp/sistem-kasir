-- T-101 — Tabel inti: ekstensi, profiles (+ trigger auth.users), products
-- Sumber kontrak: docs/DATABASE.md bagian 1 dan 2.1-2.2

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------- helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -------------------------------------------------------------- profiles
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete restrict,
  display_name text not null check (length(btrim(display_name)) between 1 and 60),
  created_at   timestamptz not null default now()
);

-- Isi profiles otomatis saat akun Auth dibuat.
-- display_name diambil dari raw_user_meta_data->>'display_name'; bila kosong
-- dipakai bagian depan email (username) sebagai cadangan.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := left(btrim(coalesce(
              nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
              split_part(coalesce(new.email, ''), '@', 1),
              'Pengguna')), 60);
  if v_name = '' then
    v_name := 'Pengguna';
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, v_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -------------------------------------------------------------- products
create table public.products (
  id            uuid primary key default gen_random_uuid(),
  sku           text unique,
  name          text not null check (length(btrim(name)) between 1 and 200),
  unit          text not null default 'pcs' check (unit in ('pcs','meter')),
  allow_decimal boolean not null default false,
  price         bigint not null check (price >= 0),
  stock         numeric(12,3) not null default 0 check (stock >= 0),
  image_path    text,            -- path di Storage (ukuran sedang)
  thumb_path    text,            -- path di Storage (thumbnail)
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid references public.profiles(id) default auth.uid(),
  constraint products_pcs_integer check (unit <> 'pcs' or allow_decimal = false),
  constraint products_stock_int   check (allow_decimal or stock = trunc(stock))
);

create index products_name_trgm   on public.products using gin (name extensions.gin_trgm_ops);
create index products_active_name on public.products (is_active, name);
-- Tambahan kecil di luar DATABASE.md: pencarian kasir juga mencari SKU dengan ILIKE '%...%'.
create index products_sku_trgm    on public.products using gin (sku extensions.gin_trgm_ops);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();
