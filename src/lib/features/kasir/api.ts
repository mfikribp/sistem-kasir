import { env } from '$env/dynamic/public';
import { supabase } from '$lib/supabase/client';
import { getErrorMessage } from '$shared/utils/errors';
import { buildSearchFilter, mapProductRow } from './search';
import type { ListProductsParams, ProductPage, ProductRow } from './types';

export const DEFAULT_PAGE_SIZE = 30;
const MAX_PAGE_SIZE = 100;
const MOCK_DELAY_MS = 200;
const PRODUCT_COLUMNS = 'id, name, sku, unit, allow_decimal, price, stock, thumb_path';

/** Dibaca saat dipanggil, bukan saat modul dimuat. Tanpa variabel = data asli. */
function isMockMode(): boolean {
  return env.PUBLIC_USE_MOCK === 'true';
}

function thumbUrlFor(path: string): string {
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

async function listMock(search: string, offset: number, limit: number): Promise<ProductPage> {
  // Dimuat dinamis supaya fixture tidak ikut bundle awal saat mock mati.
  const { FIXTURE_PRODUCTS } = await import('./__fixtures__/products');
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));

  const term = search.trim().toLowerCase();
  const matched = FIXTURE_PRODUCTS.filter(
    (p) =>
      term === '' ||
      p.name.toLowerCase().includes(term) ||
      (p.sku ?? '').toLowerCase().includes(term)
  ).sort((a, b) => a.name.localeCompare(b.name, 'id') || a.id.localeCompare(b.id));

  return {
    items: matched.slice(offset, offset + limit),
    hasMore: offset + limit < matched.length
  };
}

async function listRemote(search: string, offset: number, limit: number): Promise<ProductPage> {
  // Filter harus dipasang sebelum order/range (urutan tipe di supabase-js).
  let query = supabase.from('products').select(PRODUCT_COLUMNS).eq('is_active', true);

  const filter = buildSearchFilter(search);
  if (filter !== null) query = query.or(filter);

  // Minta limit + 1 baris untuk tahu masih ada halaman berikutnya, tanpa query hitung.
  const { data, error } = await query
    .order('name')
    .order('id')
    .range(offset, offset + limit);
  if (error) throw new Error(getErrorMessage(error));

  const rows = (data ?? []) as ProductRow[];
  return {
    items: rows.slice(0, limit).map((row) => mapProductRow(row, thumbUrlFor)),
    hasMore: rows.length > limit
  };
}

/** Daftar barang aktif untuk halaman kasir. Satu-satunya pintu ke data barang di fitur ini. */
export async function listProducts(params: ListProductsParams = {}): Promise<ProductPage> {
  const search = params.search ?? '';
  const offset = Math.max(0, Math.floor(params.offset ?? 0));
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(params.limit ?? DEFAULT_PAGE_SIZE)));
  return isMockMode() ? listMock(search, offset, limit) : listRemote(search, offset, limit);
}
