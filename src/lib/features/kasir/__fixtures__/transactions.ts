import { todayJakarta } from '$shared/utils/date';
import type { TransactionRecord } from '../types';

function wibTimeToday(hhmm: string): string {
  return `${todayJakarta()}T${hhmm}:00+07:00`;
}

export const FIXTURE_TRANSACTIONS: TransactionRecord[] = [
  {
    id: '00000000-0000-4000-8000-000000000104',
    trxNo: 104,
    createdAt: wibTimeToday('10:25'),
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
        id: 'item-104-1',
        productId: 'prod-1',
        productName: 'Gula Pasir 1 kg',
        unit: 'pcs',
        qtyMilli: 2000,
        unitPrice: 17500,
        subtotal: 35000
      },
      {
        id: 'item-104-2',
        productId: 'prod-2',
        productName: 'Kabel NYM 2x1,5 mm',
        unit: 'meter',
        qtyMilli: 400,
        unitPrice: 13333,
        subtotal: 5333
      },
      {
        id: 'item-104-3',
        productId: 'prod-3',
        productName: 'Isolasi Listrik Hitam',
        unit: 'pcs',
        qtyMilli: 1000,
        unitPrice: 2501,
        subtotal: 2501
      }
    ]
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    trxNo: 103,
    createdAt: wibTimeToday('09:50'),
    cashierName: 'Siti',
    paymentMethod: 'non_cash',
    total: 72500,
    amountReceived: null,
    changeAmount: null,
    status: 'completed',
    voidedAt: null,
    voidedByName: null,
    voidReason: null,
    items: [
      {
        id: 'item-103-1',
        productId: 'prod-4',
        productName: 'Beras Premium 5 kg',
        unit: 'pcs',
        qtyMilli: 1000,
        unitPrice: 72500,
        subtotal: 72500
      }
    ]
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    trxNo: 102,
    createdAt: wibTimeToday('09:12'),
    cashierName: 'Budi',
    paymentMethod: 'cash',
    total: 38000,
    amountReceived: 40000,
    changeAmount: 2000,
    status: 'voided',
    voidedAt: wibTimeToday('09:15'),
    voidedByName: 'Andi',
    voidReason: 'Salah pilih ukuran barang',
    items: [
      {
        id: 'item-102-1',
        productId: 'prod-5',
        productName: 'Minyak Goreng 2 liter',
        unit: 'pcs',
        qtyMilli: 1000,
        unitPrice: 38000,
        subtotal: 38000
      }
    ]
  }
];
