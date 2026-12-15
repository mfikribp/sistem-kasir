import { describe, expect, it } from 'vitest';
import { formatDeltaMilli, mapStockMovementRow, movementReasonLabel } from './movements';

describe('movementReasonLabel', () => {
  it('memetakan seluruh kode alasan sesuai DATABASE.md', () => {
    expect(movementReasonLabel('restock')).toBe('Tambah stok');
    expect(movementReasonLabel('correction')).toBe('Koreksi');
    expect(movementReasonLabel('damaged_lost')).toBe('Rusak/hilang');
    expect(movementReasonLabel('sale')).toBe('Penjualan');
    expect(movementReasonLabel('void_return')).toBe('Pembatalan transaksi');
    expect(movementReasonLabel('initial_import')).toBe('Stok awal/impor');
  });
});

describe('formatDeltaMilli', () => {
  it('memformat delta positif dan negatif dengan koma untuk meter', () => {
    expect(formatDeltaMilli(5000, 'pcs')).toBe('+5 pcs');
    expect(formatDeltaMilli(-400, 'meter')).toBe('-0,4 meter');
  });
});

describe('mapStockMovementRow', () => {
  it('mengonversi angka numeric dan nama pembuat dari join profiles', () => {
    const item = mapStockMovementRow({
      id: 'm1',
      product_id: 'p1',
      delta: -0.4,
      stock_after: 12.1,
      reason: 'sale',
      note: null,
      transaction_id: 'trx-1',
      created_at: '2026-12-07T02:41:00Z',
      creator: { display_name: 'Andi' }
    });

    expect(item).toEqual({
      id: 'm1',
      productId: 'p1',
      deltaMilli: -400,
      stockAfterMilli: 12100,
      reason: 'sale',
      note: null,
      transactionId: 'trx-1',
      createdAt: '2026-12-07T02:41:00Z',
      createdByName: 'Andi'
    });
  });

  it('memakai fallback nama "Staf" bila join profile kosong', () => {
    const item = mapStockMovementRow({
      id: 'm2',
      product_id: 'p1',
      delta: '10',
      stock_after: '10',
      reason: 'initial_import',
      note: 'Impor awal',
      transaction_id: null,
      created_at: '2026-12-07T01:00:00Z',
      creator: null
    });

    expect(item.createdByName).toBe('Staf');
    expect(item.deltaMilli).toBe(10000);
  });
});
