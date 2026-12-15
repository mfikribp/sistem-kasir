import { describe, expect, it } from 'vitest';
import { buildSearchFilter, mapProdukRow, MAX_SEARCH_LENGTH, sanitizeSearch } from './search';
import type { ProdukRow } from './types';

const baseRow: ProdukRow = {
  id: 'p1',
  name: 'Kabel NYM',
  sku: 'KBL-001',
  unit: 'meter',
  allow_decimal: true,
  price: 13333,
  stock: 2.5,
  thumb_path: null,
  image_path: null,
  is_active: true
};

describe('sanitizeSearch', () => {
  it('mengganti karakter khusus filter dengan _', () => {
    expect(sanitizeSearch('Kabel, 2 m')).toBe('Kabel_ 2 m');
    expect(sanitizeSearch('a%b(c)d')).toBe('a_b_c_d');
  });

  it('merapikan spasi berlebih', () => {
    expect(sanitizeSearch('  kabel    nym  ')).toBe('kabel nym');
  });

  it('mengembalikan kosong bila tidak ada huruf atau angka', () => {
    expect(sanitizeSearch('   ')).toBe('');
    expect(sanitizeSearch('%%%')).toBe('');
  });

  it('membatasi panjang kata kunci', () => {
    expect(sanitizeSearch('a'.repeat(MAX_SEARCH_LENGTH + 50))).toHaveLength(MAX_SEARCH_LENGTH);
  });
});

describe('buildSearchFilter', () => {
  it('membuat filter nama dan SKU', () => {
    expect(buildSearchFilter('kabel')).toBe('name.ilike.%kabel%,sku.ilike.%kabel%');
  });

  it('mengembalikan null untuk kata kunci kosong', () => {
    expect(buildSearchFilter('')).toBeNull();
    expect(buildSearchFilter('***')).toBeNull();
  });
});

describe('mapProdukRow', () => {
  const thumbUrlFor = (path: string) => `https://cdn.test/${path}`;

  it('memetakan kolom dan mengubah stok ke per-seribu', () => {
    const item = mapProdukRow(baseRow, thumbUrlFor);
    expect(item).toMatchObject({
      id: 'p1',
      name: 'Kabel NYM',
      sku: 'KBL-001',
      unit: 'meter',
      allowDecimal: true,
      price: 13333,
      stockMilli: 2500,
      thumbUrl: null,
      isActive: true
    });
  });

  it('membuat URL thumbnail bila ada path', () => {
    const item = mapProdukRow({ ...baseRow, thumb_path: 'p1/thumb-1.webp' }, thumbUrlFor);
    expect(item.thumbUrl).toBe('https://cdn.test/p1/thumb-1.webp');
  });

  it('satuan tak dikenal dianggap pcs dan harga string jadi angka', () => {
    const item = mapProdukRow(
      { ...baseRow, unit: 'lusin', price: '12500', stock: 10, is_active: false },
      thumbUrlFor
    );
    expect(item.unit).toBe('pcs');
    expect(item.price).toBe(12500);
    expect(item.stockMilli).toBe(10000);
    expect(item.isActive).toBe(false);
  });
});
