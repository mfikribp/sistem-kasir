import { describe, expect, it } from 'vitest';
import type { TransactionRow } from './history';
import {
  mapTransactionRow,
  summarizeTodayHistory,
  todayWibRange,
  validateVoidReason
} from './history';

describe('todayWibRange', () => {
  it('menghitung rentang hari WIB meski UTC masih tanggal sebelumnya', () => {
    // 10 Des 2026 18:30 UTC = 11 Des 2026 01:30 WIB
    const now = new Date('2026-12-10T18:30:00Z');
    expect(todayWibRange(now)).toEqual({
      date: '2026-12-11',
      startIso: '2026-12-11T00:00:00+07:00',
      endIso: '2026-12-12T00:00:00+07:00'
    });
  });
});

describe('validateVoidReason', () => {
  it('menolak teks kosong atau spasi saja', () => {
    expect(validateVoidReason('')).toEqual({
      ok: false,
      error: 'Alasan pembatalan wajib diisi'
    });
    expect(validateVoidReason('   \n\t ')).toEqual({
      ok: false,
      error: 'Alasan pembatalan wajib diisi'
    });
  });

  it('menerima alasan terisi dan memangkas spasi pinggir', () => {
    expect(validateVoidReason('  Salah hitung jumlah  ')).toEqual({
      ok: true,
      reason: 'Salah hitung jumlah'
    });
  });
});

describe('mapTransactionRow', () => {
  const baseRow: TransactionRow = {
    id: 'trx-1',
    trx_no: 104,
    created_at: '2026-12-11T02:15:00Z',
    payment_method: 'cash',
    total: 42834,
    amount_received: 50000,
    change_amount: 7166,
    status: 'completed',
    voided_at: null,
    void_reason: null,
    cashier: { display_name: 'Budi' },
    voider: null,
    transaction_items: [
      {
        id: 'item-2',
        product_id: 'prod-2',
        product_name: 'Kabel NYM 2x1,5 mm',
        unit: 'meter',
        qty: '0.4',
        unit_price: 13333,
        subtotal: 5333
      },
      {
        id: 'item-1',
        product_id: 'prod-1',
        product_name: 'Beras Premium 5 kg',
        unit: 'pcs',
        qty: 1,
        unit_price: 37501,
        subtotal: 37501
      }
    ]
  };

  it('memetakan transaksi tunai dengan item desimal meter dan mengurutkan item', () => {
    const mapped = mapTransactionRow(baseRow);
    expect(mapped).toEqual({
      id: 'trx-1',
      trxNo: 104,
      createdAt: '2026-12-11T02:15:00Z',
      cashierName: 'Budi',
      paymentMethod: 'cash',
      total: 42834,
      amountReceived: 50000,
      changeAmount: 7166,
      status: 'completed',
      voidedAt: null,
      voidedByName: null,
      voidReason: null,
      items: [
        {
          id: 'item-1',
          productId: 'prod-1',
          productName: 'Beras Premium 5 kg',
          unit: 'pcs',
          qtyMilli: 1000,
          unitPrice: 37501,
          subtotal: 37501
        },
        {
          id: 'item-2',
          productId: 'prod-2',
          productName: 'Kabel NYM 2x1,5 mm',
          unit: 'meter',
          qtyMilli: 400,
          unitPrice: 13333,
          subtotal: 5333
        }
      ]
    });
  });

  it('memetakan transaksi non tunai yang sudah di-void dengan array relasi', () => {
    const mapped = mapTransactionRow({
      ...baseRow,
      payment_method: 'non_cash',
      amount_received: null,
      change_amount: null,
      status: 'voided',
      voided_at: '2026-12-11T03:00:00Z',
      void_reason: 'Pembeli batal',
      cashier: [{ display_name: 'Siti' }],
      voider: [{ display_name: 'Andi' }],
      transaction_items: null
    });
    expect(mapped.paymentMethod).toBe('non_cash');
    expect(mapped.amountReceived).toBeNull();
    expect(mapped.status).toBe('voided');
    expect(mapped.cashierName).toBe('Siti');
    expect(mapped.voidedByName).toBe('Andi');
    expect(mapped.voidReason).toBe('Pembeli batal');
    expect(mapped.items).toEqual([]);
  });
});

describe('summarizeTodayHistory', () => {
  it('menghitung jumlah transaksi selesai dan dibatalkan', () => {
    const completed = mapTransactionRow({
      id: '1',
      trx_no: 1,
      created_at: '2026-12-11T01:00:00Z',
      payment_method: 'cash',
      total: 10000,
      amount_received: 10000,
      change_amount: 0,
      status: 'completed',
      voided_at: null,
      void_reason: null,
      cashier: null,
      voider: null,
      transaction_items: []
    });
    const voided = { ...completed, id: '2', status: 'voided' as const };
    expect(summarizeTodayHistory([completed, voided, completed])).toEqual({
      completedCount: 2,
      voidedCount: 1
    });
    expect(summarizeTodayHistory([])).toEqual({ completedCount: 0, voidedCount: 0 });
  });
});
