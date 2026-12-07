-- T-109 — RPC keepalive
-- Kontrak: docs/DATABASE.md bagian 4.6. Satu-satunya fungsi yang boleh dipanggil anon.

create or replace function public.keepalive()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_any boolean;
begin
  -- Query sungguhan agar tercatat sebagai aktivitas database; hasilnya tidak dibuka.
  select exists (select 1 from public.products) into v_any;
  return true;
end;
$$;

revoke execute on function public.keepalive() from public;
grant  execute on function public.keepalive() to anon, authenticated;
