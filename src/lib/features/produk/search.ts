import { toMilli } from '$shared/utils/qty';
import type { ProdukItem, ProdukRow } from './types';

export const MAX_SEARCH_LENGTH = 100;

/**
 * Bersihkan kata kunci sebelum masuk ke filter `or(...)` PostgREST.
 * Karakter pemisah/khusus (% , ( ) " \ *) diganti `_`. Di ILIKE, `_` cocok dengan satu
 * karakter apa pun, jadi "Kabel, 2 m" tetap ketemu dan filter tidak rusak.
 * Bila tidak ada huruf/angka sama sekali, hasilnya '' (berarti tanpa filter).
 */
export function sanitizeSearch(input: string): string {
  const cleaned = input
    .replace(/[%,()"\\*]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_SEARCH_LENGTH)
    .trim();
  return /[\p{L}\p{N}]/u.test(cleaned) ? cleaned : '';
}

/** Filter `or(...)` untuk nama dan SKU, atau null bila kata kunci kosong. */
export function buildSearchFilter(input: string): string | null {
  const term = sanitizeSearch(input);
  if (term === '') return null;
  return `name.ilike.%${term}%,sku.ilike.%${term}%`;
}

/** Ubah baris database ke ProdukItem. `publicUrlFor` disuntik supaya fungsi ini tetap murni. */
export function mapProdukRow(row: ProdukRow, publicUrlFor: (path: string) => string): ProdukItem {
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    unit: row.unit === 'meter' ? 'meter' : 'pcs',
    allowDecimal: row.allow_decimal,
    price: Number(row.price),
    stockMilli: toMilli(row.stock),
    thumbPath: row.thumb_path,
    imagePath: row.image_path,
    thumbUrl: row.thumb_path ? publicUrlFor(row.thumb_path) : null,
    imageUrl: row.image_path ? publicUrlFor(row.image_path) : null,
    isActive: row.is_active
  };
}
