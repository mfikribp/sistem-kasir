import { toMilli } from '$shared/utils/qty';
import type { DailyReport } from '../types';

export function buildMockDailyReport(date: string): DailyReport {
  return {
    date,
    summary: {
      transactionCount: 2,
      voidedCount: 1,
      total: 42333,
      cashTotal: 37000,
      nonCashTotal: 5333
    },
    transactions: [
      {
        id: 'mock-rpt-1',
        trxNo: 101,
        time: '09:15',
        cashierName: 'Andi',
        paymentMethod: 'cash',
        status: 'completed',
        total: 37000,
        amountReceived: 50000,
        changeAmount: 13000,
        voidReason: null,
        items: [
          {
            productName: 'Lampu LED 9 Watt',
            unit: 'pcs',
            qtyMilli: toMilli(2),
            unitPrice: 18500,
            subtotal: 37000
          }
        ]
      },
      {
        id: 'mock-rpt-2',
        trxNo: 102,
        time: '11:20',
        cashierName: 'Budi',
        paymentMethod: 'non_cash',
        status: 'completed',
        total: 5333,
        amountReceived: null,
        changeAmount: null,
        voidReason: null,
        items: [
          {
            productName: 'Kabel NYM 2x1,5 mm',
            unit: 'meter',
            qtyMilli: toMilli(0.4),
            unitPrice: 13333,
            subtotal: 5333
          }
        ]
      },
      {
        id: 'mock-rpt-3',
        trxNo: 103,
        time: '14:05',
        cashierName: 'Andi',
        paymentMethod: 'cash',
        status: 'voided',
        total: 15000,
        amountReceived: 20000,
        changeAmount: 5000,
        voidReason: 'Salah pilih ukuran barang',
        items: [
          {
            productName: 'Saklar Tunggal',
            unit: 'pcs',
            qtyMilli: toMilli(1),
            unitPrice: 15000,
            subtotal: 15000
          }
        ]
      }
    ],
    productRecap: [
      {
        productId: 'p1',
        productName: 'Kabel NYM 2x1,5 mm',
        unit: 'meter',
        qtyTotalMilli: toMilli(0.4),
        revenue: 5333
      },
      {
        productId: 'p2',
        productName: 'Lampu LED 9 Watt',
        unit: 'pcs',
        qtyTotalMilli: toMilli(2),
        revenue: 37000
      }
    ]
  };
}
