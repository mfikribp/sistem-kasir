import { describe, expect, it } from 'vitest';
import {
  MAX_NAME_LENGTH,
  MSG_UNIT_LOCKED,
  emptyFormValues,
  mapSaveError,
  validateInitialStock,
  validateProduk,
  valuesFromProduk
} from './form';
import type { ProdukFormValues, ProdukItem } from './types';

function makeValues(overrides: Partial<ProdukFormValues> = {}): ProdukFormValues {
  return { name: 'Pensil 2B', sku: 'PNS-001', unit: 'pcs', price: '2.500', ...overrides };
}

function makeItem(overrides: Partial<ProdukItem> = {}): ProdukItem {
  return {
    id: 'p1',
    name: 'Kabel',
    sku: null,
    unit: 'meter',
    allowDecimal: true,
    price: 13333,
    stockMilli: 0,
    thumbPath: null,
    imagePath: null,
    thumbUrl: null,
    imageUrl: null,
    isActive: true,
    ...overrides
  };
}

function errorsOf(values: ProdukFormValues, unitLockedTo?: 'pcs' | 'meter') {
  const result = validateProduk(values, { unitLockedTo });
  if (result.ok) throw new Error('Diharapkan ditolak, tapi lolos');
  return result.errors;
}

describe('validateProduk', () => {
  it('isian lengkap pcs menghasilkan payload tanpa desimal', () => {
    expect(validateProduk(makeValues())).toEqual({
      ok: true,
      payload: { name: 'Pensil 2B', sku: 'PNS-001', unit: 'pcs', allow_decimal: false, price: 2500 }
    });
  });

  it('satuan meter otomatis allow_decimal true', () => {
    const result = validateProduk(makeValues({ unit: 'meter' }));
    expect(result.ok && result.payload.allow_decimal).toBe(true);
  });

  it('nama dipotong spasi di kedua ujung', () => {
    const result = validateProduk(makeValues({ name: '  Pensil  ' }));
    expect(result.ok && result.payload.name).toBe('Pensil');
  });

  it('nama kosong ditolak', () => {
    expect(errorsOf(makeValues({ name: '' })).name).toBe('Nama barang wajib diisi');
  });

  it('nama spasi saja ditolak', () => {
    expect(errorsOf(makeValues({ name: '    ' })).name).toBe('Nama barang wajib diisi');
  });

  it('nama tepat 200 karakter diterima, 201 ditolak', () => {
    expect(validateProduk(makeValues({ name: 'a'.repeat(MAX_NAME_LENGTH) })).ok).toBe(true);
    expect(errorsOf(makeValues({ name: 'a'.repeat(MAX_NAME_LENGTH + 1) })).name).toBe(
      'Nama maksimal 200 karakter'
    );
  });

  it('panjang nama dihitung per karakter, bukan per unit UTF-16', () => {
    expect(validateProduk(makeValues({ name: '😀'.repeat(MAX_NAME_LENGTH) })).ok).toBe(true);
  });

  it('SKU kosong atau spasi saja dikirim sebagai null', () => {
    const empty = validateProduk(makeValues({ sku: '' }));
    const blank = validateProduk(makeValues({ sku: '   ' }));
    expect(empty.ok && empty.payload.sku).toBeNull();
    expect(blank.ok && blank.payload.sku).toBeNull();
  });

  it('SKU dipotong spasi', () => {
    const result = validateProduk(makeValues({ sku: ' PNS-001 ' }));
    expect(result.ok && result.payload.sku).toBe('PNS-001');
  });

  it('harga 0 diterima', () => {
    const result = validateProduk(makeValues({ price: '0' }));
    expect(result.ok && result.payload.price).toBe(0);
  });

  it('harga kosong ditolak', () => {
    expect(errorsOf(makeValues({ price: '' })).price).toBe('Harga wajib diisi');
  });

  it('harga berkoma ditolak', () => {
    expect(errorsOf(makeValues({ price: '12,5' })).price).toBe(
      'Nominal rupiah harus bilangan bulat (tanpa koma)'
    );
  });

  it('harga bukan angka atau negatif ditolak', () => {
    expect(errorsOf(makeValues({ price: 'abc' })).price).toBe('Nominal rupiah tidak valid');
    expect(errorsOf(makeValues({ price: '-5' })).price).toBe('Nominal rupiah tidak valid');
  });

  it('harga dengan titik ribuan dibaca sebagai bilangan bulat', () => {
    const result = validateProduk(makeValues({ price: '12.500' }));
    expect(result.ok && result.payload.price).toBe(12500);
  });

  it('beberapa kolom salah dilaporkan sekaligus', () => {
    const errors = errorsOf(makeValues({ name: '', price: '' }));
    expect(Object.keys(errors).sort()).toEqual(['name', 'price']);
  });

  it('satuan terkunci: berbeda ditolak', () => {
    expect(errorsOf(makeValues({ unit: 'pcs' }), 'meter').unit).toBe(MSG_UNIT_LOCKED);
  });

  it('satuan terkunci: sama diterima', () => {
    expect(validateProduk(makeValues({ unit: 'meter' }), { unitLockedTo: 'meter' }).ok).toBe(true);
  });
});

describe('emptyFormValues dan valuesFromProduk', () => {
  it('form kosong untuk barang baru', () => {
    expect(emptyFormValues()).toEqual({ name: '', sku: '', unit: 'pcs', price: '' });
  });

  it('barang tanpa SKU: SKU jadi teks kosong, harga bertitik ribuan', () => {
    expect(valuesFromProduk(makeItem())).toEqual({
      name: 'Kabel',
      sku: '',
      unit: 'meter',
      price: '13.333'
    });
  });

  it('barang dengan SKU dan harga 0', () => {
    const values = valuesFromProduk(makeItem({ sku: 'KBL-1', price: 0 }));
    expect(values.sku).toBe('KBL-1');
    expect(values.price).toBe('0');
  });

  it('hasil valuesFromProduk lolos validasi dengan harga yang sama', () => {
    const item = makeItem({ sku: 'KBL-1', price: 1250000 });
    const result = validateProduk(valuesFromProduk(item));
    expect(result.ok && result.payload.price).toBe(1250000);
  });
});

describe('mapSaveError', () => {
  it('error Postgres 23505 jadi pesan SKU ganda di kolom sku', () => {
    const raw = { code: '23505', message: 'duplicate key value violates unique constraint' };
    expect(mapSaveError(raw)).toEqual({
      message: 'SKU sudah dipakai barang lain',
      field: 'sku'
    });
  });

  it('Error berpesan SKU ganda dari api.ts tetap menunjuk kolom sku', () => {
    expect(mapSaveError(new Error('SKU sudah dipakai barang lain')).field).toBe('sku');
  });

  it('kode database dipetakan ke pesan Indonesia tanpa kolom', () => {
    expect(mapSaveError({ message: 'NOT_AUTHENTICATED' })).toEqual({
      message: 'Sesi berakhir, silakan login lagi',
      field: null
    });
  });

  it('pesan jaringan dari api.ts dipertahankan', () => {
    const message = 'Tidak ada koneksi. Periksa internet lalu coba lagi.';
    expect(mapSaveError(new Error(message))).toEqual({ message, field: null });
  });

  it('nilai tak dikenal jadi pesan umum', () => {
    expect(mapSaveError(undefined)).toEqual({
      message: 'Terjadi kesalahan. Coba lagi.',
      field: null
    });
  });
});

describe('validateInitialStock', () => {
  it('kosong atau nol mengembalikan 0', () => {
    expect(validateInitialStock('', false)).toEqual({ ok: true, milli: 0 });
    expect(validateInitialStock('   ', true)).toEqual({ ok: true, milli: 0 });
    expect(validateInitialStock('0', false)).toEqual({ ok: true, milli: 0 });
    expect(validateInitialStock('0,0', true)).toEqual({ ok: true, milli: 0 });
  });

  it('pcs bulat valid, desimal ditolak', () => {
    expect(validateInitialStock('25', false)).toEqual({ ok: true, milli: 25000 });
    expect(validateInitialStock('2,5', false)).toEqual({
      ok: false,
      error: 'Stok awal satuan pcs harus bilangan bulat'
    });
  });

  it('meter desimal hingga 3 angka valid', () => {
    expect(validateInitialStock('12,375', true)).toEqual({ ok: true, milli: 12375 });
  });

  it('lebih dari 3 desimal atau negatif ditolak', () => {
    expect(validateInitialStock('1,2345', true).ok).toBe(false);
    expect(validateInitialStock('-5', false).ok).toBe(false);
    expect(validateInitialStock('abc', false).ok).toBe(false);
  });
});
