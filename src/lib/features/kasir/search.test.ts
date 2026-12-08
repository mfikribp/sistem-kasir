import { describe, expect, it } from 'vitest';
import { buildSearchFilter, mapProductRow, MAX_SEARCH_LENGTH, sanitizeSearch } from './search';
import type { ProductRow } from './types';

describe('sanitizeSearch', () => {
  it('merapikan spasi dan mempertahankan huruf beraksen serta angka', () => {
    expect(sanitizeSearch('  Kabél   NYM  2x1,5 ')).toBe('Kabél NYM 2x1_5');
  });

  it('mengganti karakter pemisah dan khusus dengan garis bawah', () => {
    expect(sanitizeSearch('a,b(c)"d\\e%f*g')).toBe('a_b_c__d_e_f_g');
  });

  it('mengembalikan string kosong bila tidak ada huruf atau angka', () => {
    expect(sanitizeSearch('   ')).toBe('');
    expect(sanitizeSearch(' ,%() ')).toBe('');
    expect(sanitizeSearch('_')).toBe('');
  });

  it('memotong sampai panjang maksimal', () => {
    expect(sanitizeSearch('a'.repeat(150))).toHaveLength(MAX_SEARCH_LENGTH);
    expect(sanitizeSearch('a'.repeat(99) + ' bbb')).toBe('a'.repeat(99));
  });
});

describe('buildSearchFilter', () => {
  it('null bila kata kunci kosong', () => {
    expect(buildSearchFilter('   ')).toBeNull();
    expect(buildSearchFilter('%%')).toBeNull();
  });

  it('mencari di nama dan SKU', () => {
    expect(buildSearchFilter('kabel')).toBe('name.ilike.%kabel%,sku.ilike.%kabel%');
  });

  it('koma dari pengguna tidak menambah pemisah filter', () => {
    const filter = buildSearchFilter('a,b') ?? '';
    expect(filter.split(',')).toHaveLength(2);
  });
});

describe('mapProductRow', () => {
  const urlFor = (path: string) => `https://cdn.test/${path}`;
  const row: ProductRow = {
    id: 'p1',
    name: 'Kabel',
    sku: 'K-1',
    unit: 'meter',
    allow_decimal: true,
    price: 13333,
    stock: '12.4',
    thumb_path: 'p1/thumb-1.webp'
  };

  it('memetakan barang meter dengan stok desimal', () => {
    expect(mapProductRow(row, urlFor)).toEqual({
      id: 'p1',
      name: 'Kabel',
      sku: 'K-1',
      unit: 'meter',
      allowDecimal: true,
      price: 13333,
      stockMilli: 12400,
      thumbUrl: 'https://cdn.test/p1/thumb-1.webp'
    });
  });

  it('memetakan barang pcs tanpa SKU dan tanpa gambar', () => {
    const mapped = mapProductRow(
      {
        ...row,
        unit: 'pcs',
        allow_decimal: false,
        sku: null,
        thumb_path: null,
        price: '25000',
        stock: 5
      },
      urlFor
    );
    expect(mapped.unit).toBe('pcs');
    expect(mapped.sku).toBeNull();
    expect(mapped.thumbUrl).toBeNull();
    expect(mapped.price).toBe(25000);
    expect(mapped.stockMilli).toBe(5000);
  });

  it('satuan tidak dikenal dianggap pcs', () => {
    expect(mapProductRow({ ...row, unit: 'box' }, urlFor).unit).toBe('pcs');
  });
});
