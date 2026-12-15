import { env } from '$env/dynamic/public';
import { supabase } from '$lib/supabase/client';
import { ERROR_MESSAGES, getErrorMessage } from '$shared/utils/errors';
import { MAX_QTY_MILLI, fromMilli, toMilli } from '$shared/utils/qty';
import { buildSearchFilter, mapProdukRow } from './search';
import type {
  AdjustStockParams,
  ListProdukParams,
  ProductStatus,
  ProdukItem,
  ProdukPage,
  ProdukPayload,
  ProdukRow
} from './types';

export const DEFAULT_PAGE_SIZE = 30;
const MAX_PAGE_SIZE = 100;
const MOCK_DELAY_MS = 200;
const PRODUK_COLUMNS = 'id, name, sku, unit, allow_decimal, price, stock, thumb_path, is_active';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Salinan fixture selama sesi agar tambah/ubah barang & cek SKU ganda bisa diuji di mode mock.
let mockItems: ProdukItem[] | null = null;
let nextMockId = 1;

/** Dibaca saat dipanggil, bukan saat modul dimuat. Tanpa variabel = data asli. */
function isMockMode(): boolean {
  return env.PUBLIC_USE_MOCK === 'true';
}

function thumbUrlFor(path: string): string {
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

function pickPayload(payload: ProdukPayload): ProdukPayload {
  return {
    name: payload.name,
    sku: payload.sku,
    unit: payload.unit,
    allow_decimal: payload.allow_decimal,
    price: payload.price
  };
}

function hasDuplicateSku(
  items: readonly ProdukItem[],
  sku: string | null,
  excludeId?: string
): boolean {
  return sku !== null && items.some((p) => p.id !== excludeId && p.sku === sku);
}

async function getMockItems(): Promise<ProdukItem[]> {
  if (mockItems === null) {
    // Dimuat dinamis supaya fixture tidak ikut bundle awal saat mock mati.
    const { FIXTURE_PRODUK } = await import('./__fixtures__/products');
    mockItems = FIXTURE_PRODUK.map((item) => ({ ...item }));
  }
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
  return mockItems;
}

async function listMock(
  search: string,
  status: ProductStatus,
  offset: number,
  limit: number
): Promise<ProdukPage> {
  const items = await getMockItems();
  const term = search.trim().toLowerCase();
  const wantActive = status === 'active';
  const matched = items
    .filter(
      (p) =>
        p.isActive === wantActive &&
        (term === '' ||
          p.name.toLowerCase().includes(term) ||
          (p.sku ?? '').toLowerCase().includes(term))
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'id') || a.id.localeCompare(b.id));

  return {
    items: matched.slice(offset, offset + limit),
    hasMore: offset + limit < matched.length
  };
}

async function listRemote(
  search: string,
  status: ProductStatus,
  offset: number,
  limit: number
): Promise<ProdukPage> {
  // Filter harus dipasang sebelum order/range (urutan tipe di supabase-js).
  let query = supabase
    .from('products')
    .select(PRODUK_COLUMNS)
    .eq('is_active', status === 'active');

  const filter = buildSearchFilter(search);
  if (filter !== null) query = query.or(filter);

  // Minta limit + 1 baris untuk tahu masih ada halaman berikutnya, tanpa query hitung.
  const { data, error } = await query
    .order('name')
    .order('id')
    .range(offset, offset + limit);
  if (error) throw new Error(getErrorMessage(error));

  const rows = (data ?? []) as ProdukRow[];
  return {
    items: rows.slice(0, limit).map((row) => mapProdukRow(row, thumbUrlFor)),
    hasMore: rows.length > limit
  };
}

/** Daftar barang untuk halaman kelola (aktif atau arsip). Satu-satunya pintu data barang di fitur ini. */
export async function listProduk(params: ListProdukParams = {}): Promise<ProdukPage> {
  const search = params.search ?? '';
  const status = params.status ?? 'active';
  const offset = Math.max(0, Math.floor(params.offset ?? 0));
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(params.limit ?? DEFAULT_PAGE_SIZE)));
  return isMockMode()
    ? listMock(search, status, offset, limit)
    : listRemote(search, status, offset, limit);
}

/** Ambil satu barang berdasarkan id, atau `null` bila tidak ditemukan. */
export async function getProduk(id: string): Promise<ProdukItem | null> {
  if (isMockMode()) {
    const items = await getMockItems();
    const found = items.find((p) => p.id === id);
    return found ? { ...found } : null;
  }

  // Id non-UUID ditolak lokal agar tidak memicu error sintaks Postgres saat url diketik manual.
  if (!UUID_RE.test(id)) return null;

  const { data, error } = await supabase
    .from('products')
    .select(PRODUK_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(getErrorMessage(error));

  return data ? mapProdukRow(data as ProdukRow, thumbUrlFor) : null;
}

/** Simpan barang baru. Mengembalikan id barang yang baru dibuat. */
export async function createProduk(payload: ProdukPayload): Promise<string> {
  const body = pickPayload(payload);

  if (isMockMode()) {
    const items = await getMockItems();
    if (hasDuplicateSku(items, body.sku)) {
      throw new Error(ERROR_MESSAGES.SKU_EXISTS);
    }
    const id = `fixture-new-${nextMockId++}`;
    items.push({
      id,
      name: body.name,
      sku: body.sku,
      unit: body.unit,
      allowDecimal: body.allow_decimal,
      price: body.price,
      stockMilli: 0,
      thumbUrl: null,
      isActive: true
    });
    return id;
  }

  const { data, error } = await supabase.from('products').insert(body).select('id').single();
  if (error) throw new Error(getErrorMessage(error));
  return (data as { id: string }).id;
}

/** Perbarui nama, SKU, satuan, atau harga barang yang sudah ada. */
export async function updateProduk(id: string, payload: ProdukPayload): Promise<void> {
  const body = pickPayload(payload);

  if (isMockMode()) {
    const items = await getMockItems();
    const index = items.findIndex((p) => p.id === id);
    if (index === -1) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);
    if (hasDuplicateSku(items, body.sku, id)) {
      throw new Error(ERROR_MESSAGES.SKU_EXISTS);
    }
    items[index] = {
      ...items[index],
      name: body.name,
      sku: body.sku,
      unit: body.unit,
      allowDecimal: body.allow_decimal,
      price: body.price
    };
    return;
  }

  if (!UUID_RE.test(id)) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);

  const { data, error } = await supabase.from('products').update(body).eq('id', id).select('id');
  if (error) throw new Error(getErrorMessage(error));
  if (!data || data.length === 0) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);
}

const VALID_STOCK_REASONS = new Set(['restock', 'correction', 'damaged_lost', 'initial_import']);

/** Ubah stok barang lewat RPC `adjust_stock`. Mengembalikan stok terbaru (dalam per-seribu). */
export async function adjustStock(params: AdjustStockParams): Promise<number> {
  if (isMockMode()) {
    const items = await getMockItems();
    const index = items.findIndex((p) => p.id === params.productId);
    if (index === -1) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);

    if (!Number.isSafeInteger(params.deltaMilli) || params.deltaMilli === 0) {
      throw new Error(ERROR_MESSAGES.INVALID_QTY);
    }
    if (!VALID_STOCK_REASONS.has(params.reason)) {
      throw new Error(ERROR_MESSAGES.INVALID_REASON);
    }

    const current = items[index];
    if (!current) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);
    if (!current.allowDecimal && params.deltaMilli % 1000 !== 0) {
      throw new Error(ERROR_MESSAGES.QTY_NOT_INTEGER);
    }

    const nextMilli = current.stockMilli + params.deltaMilli;
    if (nextMilli < 0) throw new Error(ERROR_MESSAGES.STOCK_NEGATIVE);
    if (nextMilli > MAX_QTY_MILLI) throw new Error(ERROR_MESSAGES.INVALID_QTY);

    items[index] = { ...current, stockMilli: nextMilli };
    return nextMilli;
  }

  if (!UUID_RE.test(params.productId)) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);

  const { data, error } = await supabase.rpc('adjust_stock', {
    p_product_id: params.productId,
    p_delta: fromMilli(params.deltaMilli),
    p_reason: params.reason,
    p_note: params.note
  });
  if (error) throw new Error(getErrorMessage(error));
  return toMilli(data);
}
