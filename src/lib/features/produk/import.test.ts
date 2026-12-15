import { describe, expect, it } from 'vitest';
import {
  IMPORT_TEMPLATE_CSV,
  chunkImportRows,
  mapImportBatchResponse,
  parseAndValidateImportCsv,
  simulateMockImportBatch
} from './import';

describe('parseAndValidateImportCsv', () => {
  it('memvalidasi template bawaan dan menerima koma desimal', () => {
    const result = parseAndValidateImportCsv(IMPORT_TEMPLATE_CSV);
    expect(result.errors).toEqual([]);
    expect(result.validRows).toHaveLength(2);
    expect(result.validRows[0]).toMatchObject({
      lineNumber: 2,
      stockMilli: 20_000,
      payload: { name: 'Pensil 2B', sku: 'PNS-001', unit: 'pcs', price: 2500, stock: 20 }
    });
    expect(result.validRows[1]).toMatchObject({
      lineNumber: 3,
      stockMilli: 12_500,
      payload: { name: 'Kabel NYM 2x1,5', sku: 'KBL-015', unit: 'meter', price: 13333, stock: 12.5 }
    });
  });

  it('mendukung pemisah titik koma (ekspor Excel lokal)', () => {
    const csv = 'nama;sku;satuan;harga;stok\nTali Rafia;;meter;1500;"0,4"\n';
    const result = parseAndValidateImportCsv(csv);
    expect(result.errors).toEqual([]);
    expect(result.validRows[0]?.payload).toEqual({
      name: 'Tali Rafia',
      sku: null,
      unit: 'meter',
      price: 1500,
      stock: 0.4
    });
  });

  it('melaporkan error per baris: nama kosong, unit salah, harga tidak bulat, stok desimal pcs, SKU ganda', () => {
    const csv = [
      'nama,sku,satuan,harga,stok',
      ',SKU-1,pcs,1000,1',
      'Barang B,SKU-2,kg,1000,1',
      'Barang C,SKU-3,pcs,12.5,1',
      'Barang D,SKU-4,pcs,1000,"1,5"',
      'Barang E,SKU-DUP,pcs,1000,2',
      'Barang F,SKU-DUP,pcs,2000,3'
    ].join('\n');

    const result = parseAndValidateImportCsv(csv);
    expect(result.validRows).toHaveLength(1);
    expect(result.errors).toEqual([
      expect.objectContaining({ lineNumber: 2, code: 'NAME_REQUIRED' }),
      expect.objectContaining({ lineNumber: 3, code: 'INVALID_UNIT' }),
      expect.objectContaining({ lineNumber: 4, code: 'INVALID_PRICE' }),
      expect.objectContaining({ lineNumber: 5, code: 'INVALID_STOCK' }),
      expect.objectContaining({ lineNumber: 7, code: 'DUPLICATE_SKU_IN_FILE' })
    ]);
  });

  it('menolak file tanpa header wajib', () => {
    const result = parseAndValidateImportCsv('kolom1,kolom2\na,b\n');
    expect(result.validRows).toHaveLength(0);
    expect(result.errors[0]?.code).toBe('INVALID_HEADER');
  });
});

describe('chunkImportRows', () => {
  it('membagi baris menjadi batch maksimal 500', () => {
    const items = Array.from({ length: 1005 }, (_, i) => i + 1);
    const batches = chunkImportRows(items, 500);
    expect(batches).toHaveLength(3);
    expect(batches[0]).toHaveLength(500);
    expect(batches[1]).toHaveLength(500);
    expect(batches[2]).toHaveLength(5);
  });
});

describe('mapImportBatchResponse & simulateMockImportBatch', () => {
  it('memetakan nomor baris error RPC kembali ke nomor baris CSV', () => {
    const parsed = parseAndValidateImportCsv(IMPORT_TEMPLATE_CSV);
    const mapped = mapImportBatchResponse(
      { inserted: 0, errors: [{ row: 2, code: 'SKU_EXISTS' }] },
      parsed.validRows
    );
    expect(mapped.inserted).toBe(0);
    expect(mapped.errors).toEqual([
      { lineNumber: 3, code: 'SKU_EXISTS', message: 'SKU sudah dipakai barang lain' }
    ]);
  });

  it('mendeteksi SKU yang sudah ada pada mode mock', () => {
    const parsed = parseAndValidateImportCsv(IMPORT_TEMPLATE_CSV);
    const res = simulateMockImportBatch(new Set(['KBL-015']), parsed.validRows);
    expect(res.inserted).toBe(0);
    expect(res.errors[0]).toMatchObject({ lineNumber: 3, code: 'SKU_EXISTS' });
  });
});
