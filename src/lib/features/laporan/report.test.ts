import { describe, expect, it } from 'vitest';
import { mapDailyReportResponse } from './report';

describe('mapDailyReportResponse', () => {
  it('memetakan ringkasan, transaksi (termasuk void), dan rekap barang dari JSON RPC', () => {
    const report = mapDailyReportResponse(
      {
        date: '2026-12-07',
        summary: {
          transaction_count: 1,
          voided_count: 1,
          total: 5333,
          cash_total: 5333,
          non_cash_total: 0
        },
        transactions: [
          {
            id: 't1',
            trx_no: 123,
            time: '09:41',
            cashier_name: 'Andi',
            payment_method: 'cash',
            status: 'completed',
            total: 5333,
            amount_received: 10000,
            change_amount: 4667,
            void_reason: null,
            items: [
              {
                product_name: 'Kabel',
                unit: 'meter',
                qty: 0.4,
                unit_price: 13333,
                subtotal: 5333
              }
            ]
          },
          {
            id: 't2',
            trx_no: 124,
            time: '10:05',
            cashier_name: 'Budi',
            payment_method: 'non_cash',
            status: 'voided',
            total: 5000,
            amount_received: null,
            change_amount: null,
            void_reason: 'Salah input',
            items: []
          }
        ],
        product_recap: [
          {
            product_id: 'p1',
            product_name: 'Kabel',
            unit: 'meter',
            qty_total: 0.4,
            revenue: 5333
          }
        ]
      },
      '2026-12-07'
    );

    expect(report.date).toBe('2026-12-07');
    expect(report.summary).toEqual({
      transactionCount: 1,
      voidedCount: 1,
      total: 5333,
      cashTotal: 5333,
      nonCashTotal: 0
    });
    expect(report.transactions[0]?.items[0]?.qtyMilli).toBe(400);
    expect(report.transactions[1]?.status).toBe('voided');
    expect(report.transactions[1]?.voidReason).toBe('Salah input');
    expect(report.productRecap[0]?.qtyTotalMilli).toBe(400);
  });
});
