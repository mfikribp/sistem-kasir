import { env } from '$env/dynamic/public';
import { supabase } from '$lib/supabase/client';
import type { Json } from '$lib/supabase/database.types';
import { ERROR_MESSAGES, getErrorMessage } from '$shared/utils/errors';
import { MAX_QTY_MILLI, fromMilli, toMilli } from '$shared/utils/qty';
import { buildImagePaths, collectOldImagePaths, type CompressedProductImages } from './image';
import {
  mapImportBatchResponse,
  simulateMockImportBatch,
  type ImportRowError,
  type ParsedImportRow
} from './import';
import {
  mapStockMovementRow,
  type StockMovementItem,
  type StockMovementPage,
  type StockMovementRow
} from './movements';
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
const PRODUCT_IMAGES_BUCKET = 'product-images';
const PRODUK_COLUMNS =
  'id, name, sku, unit, allow_decimal, price, stock, thumb_path, image_path, is_active';
const MOVEMENT_COLUMNS = `
  id, product_id, delta, stock_after, reason, note, transaction_id, created_at,
  creator:profiles!stock_movements_created_by_fkey(display_name)
`;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Salinan fixture selama sesi agar tambah/ubah barang & cek SKU ganda bisa diuji di mode mock.
let mockItems: ProdukItem[] | null = null;
let mockMovements: StockMovementItem[] | null = null;
let nextMockId = 1;
let nextMockMovementId = 1;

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

async function getMockMovements(): Promise<StockMovementItem[]> {
  if (mockMovements === null) {
    const items = await getMockItems();
    const baseTime = Date.UTC(2026, 11, 7, 1, 0, 0);
    mockMovements = items
      .filter((item) => item.stockMilli > 0)
      .map((item, idx) => ({
        id: `mock-mov-init-${idx + 1}`,
        productId: item.id,
        deltaMilli: item.stockMilli,
        stockAfterMilli: item.stockMilli,
        reason: 'initial_import' as const,
        note: 'Stok awal contoh',
        transactionId: null,
        createdAt: new Date(baseTime - idx * 60_000).toISOString(),
        createdByName: 'Andi'
      }));
  }
  return mockMovements;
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
      thumbPath: null,
      imagePath: null,
      thumbUrl: null,
      imageUrl: null,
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

/** Arsipkan atau aktifkan kembali barang (BR-06: tidak ada hapus permanen). */
export async function setProdukActive(id: string, isActive: boolean): Promise<void> {
  if (isMockMode()) {
    const items = await getMockItems();
    const index = items.findIndex((p) => p.id === id);
    if (index === -1) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);
    const current = items[index];
    if (!current) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);
    items[index] = { ...current, isActive };
    return;
  }

  if (!UUID_RE.test(id)) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);

  const { data, error } = await supabase
    .from('products')
    .update({ is_active: isActive })
    .eq('id', id)
    .select('id');
  if (error) throw new Error(getErrorMessage(error));
  if (!data || data.length === 0) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);
}

const VALID_STOCK_REASONS = new Set(['restock', 'correction', 'damaged_lost', 'initial_import']);

/** Ubah stok barang lewat RPC `adjust_stock`. Mengembalikan stok terbaru (dalam per-seribu). */
export async function adjustStock(params: AdjustStockParams): Promise<number> {
  if (isMockMode()) {
    const items = await getMockItems();
    const movements = await getMockMovements();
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
    movements.unshift({
      id: `mock-mov-${nextMockMovementId++}`,
      productId: current.id,
      deltaMilli: params.deltaMilli,
      stockAfterMilli: nextMilli,
      reason: params.reason,
      note: params.note ?? null,
      transactionId: null,
      createdAt: new Date().toISOString(),
      createdByName: 'Staf Uji'
    });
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

/** Daftar riwayat pergerakan stok per barang dengan pagination (terbaru di atas). */
export async function listStockMovements(
  productId: string,
  params: { offset?: number; limit?: number } = {}
): Promise<StockMovementPage> {
  const offset = Math.max(0, Math.floor(params.offset ?? 0));
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(params.limit ?? DEFAULT_PAGE_SIZE)));

  if (isMockMode()) {
    const movements = await getMockMovements();
    await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
    const filtered = movements.filter((m) => m.productId === productId);
    return {
      items: filtered.slice(offset, offset + limit),
      hasMore: offset + limit < filtered.length
    };
  }

  if (!UUID_RE.test(productId)) return { items: [], hasMore: false };

  const { data, error } = await supabase
    .from('stock_movements')
    .select(MOVEMENT_COLUMNS)
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(offset, offset + limit);
  if (error) throw new Error(getErrorMessage(error));

  const rows = (data ?? []) as unknown as StockMovementRow[];
  return {
    items: rows.slice(0, limit).map(mapStockMovementRow),
    hasMore: rows.length > limit
  };
}

export interface ProductImagePaths {
  thumbPath: string | null;
  imagePath: string | null;
}

/**
 * Unggah thumbnail + gambar sedang berversi ke Storage, perbarui path di tabel `products`,
 * lalu hapus berkas lama (DATABASE.md bagian 6).
 */
export async function uploadProdukImage(
  productId: string,
  compressed: CompressedProductImages,
  oldPaths: ProductImagePaths,
  onProgress?: (percent: number, label: string) => void
): Promise<ProductImagePaths> {
  const epoch = Date.now();
  const nextPaths = buildImagePaths(productId, epoch, compressed.thumb.ext, compressed.medium.ext);

  if (isMockMode()) {
    onProgress?.(35, 'Mengunggah thumbnail...');
    await new Promise((resolve) => setTimeout(resolve, 150));
    onProgress?.(75, 'Mengunggah gambar...');
    await new Promise((resolve) => setTimeout(resolve, 150));
    const items = await getMockItems();
    const index = items.findIndex((p) => p.id === productId);
    if (index === -1) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);
    const previewUrl = URL.createObjectURL(compressed.thumb.blob);
    const mediumUrl = URL.createObjectURL(compressed.medium.blob);
    items[index] = {
      ...items[index]!,
      thumbPath: nextPaths.thumbPath,
      imagePath: nextPaths.mediumPath,
      thumbUrl: previewUrl,
      imageUrl: mediumUrl
    };
    onProgress?.(100, 'Foto tersimpan');
    return { thumbPath: nextPaths.thumbPath, imagePath: nextPaths.mediumPath };
  }

  if (!UUID_RE.test(productId)) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);

  onProgress?.(20, 'Mengunggah thumbnail...');
  const thumbUpload = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(nextPaths.thumbPath, compressed.thumb.blob, {
      contentType: compressed.thumb.mimeType,
      cacheControl: '31536000',
      upsert: false
    });
  if (thumbUpload.error) throw new Error(getErrorMessage(thumbUpload.error));

  onProgress?.(55, 'Mengunggah gambar...');
  const mediumUpload = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(nextPaths.mediumPath, compressed.medium.blob, {
      contentType: compressed.medium.mimeType,
      cacheControl: '31536000',
      upsert: false
    });
  if (mediumUpload.error) {
    await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([nextPaths.thumbPath]);
    throw new Error(getErrorMessage(mediumUpload.error));
  }

  onProgress?.(85, 'Menyimpan tautan foto...');
  const { error: dbError } = await supabase
    .from('products')
    .update({ thumb_path: nextPaths.thumbPath, image_path: nextPaths.mediumPath })
    .eq('id', productId);
  if (dbError) {
    await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .remove([nextPaths.thumbPath, nextPaths.mediumPath]);
    throw new Error(getErrorMessage(dbError));
  }

  const toDelete = collectOldImagePaths(oldPaths, {
    thumbPath: nextPaths.thumbPath,
    imagePath: nextPaths.mediumPath
  });
  if (toDelete.length > 0) {
    await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(toDelete);
  }

  onProgress?.(100, 'Foto tersimpan');
  return { thumbPath: nextPaths.thumbPath, imagePath: nextPaths.mediumPath };
}

/** Hapus gambar barang dari Storage dan kosongkan path di tabel `products`. */
export async function removeProdukImage(
  productId: string,
  oldPaths: ProductImagePaths
): Promise<void> {
  if (isMockMode()) {
    const items = await getMockItems();
    const index = items.findIndex((p) => p.id === productId);
    if (index === -1) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);
    items[index] = {
      ...items[index]!,
      thumbPath: null,
      imagePath: null,
      thumbUrl: null,
      imageUrl: null
    };
    return;
  }

  if (!UUID_RE.test(productId)) throw new Error(ERROR_MESSAGES.PRODUCT_NOT_FOUND);

  const { error } = await supabase
    .from('products')
    .update({ thumb_path: null, image_path: null })
    .eq('id', productId);
  if (error) throw new Error(getErrorMessage(error));

  const toDelete = collectOldImagePaths(oldPaths);
  if (toDelete.length > 0) {
    await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(toDelete);
  }
}

/** Kirim satu batch (≤ 500 baris) barang baru lewat RPC `import_products`. */
export async function importProdukBatch(
  batch: readonly ParsedImportRow[]
): Promise<{ inserted: number; errors: ImportRowError[] }> {
  if (batch.length === 0) return { inserted: 0, errors: [] };

  if (isMockMode()) {
    const items = await getMockItems();
    const movements = await getMockMovements();
    const existingSkus = new Set(items.map((p) => p.sku).filter((s): s is string => s !== null));
    const result = simulateMockImportBatch(existingSkus, batch);
    if (result.errors.length > 0) return result;

    const nowIso = new Date().toISOString();
    for (const row of batch) {
      const id = `fixture-imp-${nextMockId++}`;
      items.push({
        id,
        name: row.payload.name,
        sku: row.payload.sku,
        unit: row.payload.unit,
        allowDecimal: row.payload.unit === 'meter',
        price: row.payload.price,
        stockMilli: row.stockMilli,
        thumbPath: null,
        imagePath: null,
        thumbUrl: null,
        imageUrl: null,
        isActive: true
      });
      if (row.stockMilli > 0) {
        movements.unshift({
          id: `mock-mov-${nextMockMovementId++}`,
          productId: id,
          deltaMilli: row.stockMilli,
          stockAfterMilli: row.stockMilli,
          reason: 'initial_import',
          note: 'Impor CSV',
          transactionId: null,
          createdAt: nowIso,
          createdByName: 'Staf Uji'
        });
      }
    }
    return { inserted: batch.length, errors: [] };
  }

  const pRows = batch.map((row) => ({
    sku: row.payload.sku,
    name: row.payload.name,
    unit: row.payload.unit,
    price: row.payload.price,
    stock: row.payload.stock
  }));

  const { data, error } = await supabase.rpc('import_products', {
    p_rows: pRows as unknown as Json
  });
  if (error) throw new Error(getErrorMessage(error));
  return mapImportBatchResponse(data, batch);
}
