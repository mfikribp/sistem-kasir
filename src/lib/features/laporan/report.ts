/**
 * Logika murni pemetaan laporan harian dari RPC `daily_report` (T-401, DATABASE.md bagian 4.5).
 */
import { MSG_UNKNOWN } from '$shared/utils/errors';
import { toMilli } from '$shared/utils/qty';
import type {
  DailyReport,
  DailyReportItem,
  DailyReportProductRecap,
  DailyReportSummary,
  DailyReportTransaction
} from './types';

function asObject(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(MSG_UNKNOWN);
  }
  return value as Record<string, unknown>;
}

function asNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined) return fallback;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function mapItem(raw: unknown): DailyReportItem {
  const obj = asObject(raw);
  return {
    productName: asString(obj.product_name),
    unit: obj.unit === 'meter' ? 'meter' : 'pcs',
    qtyMilli: toMilli(asNumber(obj.qty)),
    unitPrice: asNumber(obj.unit_price),
    subtotal: asNumber(obj.subtotal)
  };
}

function mapTransaction(raw: unknown): DailyReportTransaction {
  const obj = asObject(raw);
  const items = Array.isArray(obj.items) ? obj.items.map(mapItem) : [];
  return {
    id: asString(obj.id),
    trxNo: asNumber(obj.trx_no),
    time: asString(obj.time),
    cashierName: asString(obj.cashier_name, 'Kasir'),
    paymentMethod: obj.payment_method === 'non_cash' ? 'non_cash' : 'cash',
    status: obj.status === 'voided' ? 'voided' : 'completed',
    total: asNumber(obj.total),
    amountReceived: asNullableNumber(obj.amount_received),
    changeAmount: asNullableNumber(obj.change_amount),
    voidReason: typeof obj.void_reason === 'string' ? obj.void_reason : null,
    items
  };
}

function mapRecap(raw: unknown): DailyReportProductRecap {
  const obj = asObject(raw);
  return {
    productId: asString(obj.product_id),
    productName: asString(obj.product_name),
    unit: obj.unit === 'meter' ? 'meter' : 'pcs',
    qtyTotalMilli: toMilli(asNumber(obj.qty_total)),
    revenue: asNumber(obj.revenue)
  };
}

/** Ubah respons JSON RPC `daily_report` ke tipe tampilan laporan harian. */
export function mapDailyReportResponse(raw: unknown, fallbackDate: string): DailyReport {
  const root = asObject(raw);
  const sumRaw = asObject(root.summary ?? {});
  const summary: DailyReportSummary = {
    transactionCount: asNumber(sumRaw.transaction_count),
    voidedCount: asNumber(sumRaw.voided_count),
    total: asNumber(sumRaw.total),
    cashTotal: asNumber(sumRaw.cash_total),
    nonCashTotal: asNumber(sumRaw.non_cash_total)
  };

  const transactions = Array.isArray(root.transactions)
    ? root.transactions.map(mapTransaction)
    : [];
  const productRecap = Array.isArray(root.product_recap) ? root.product_recap.map(mapRecap) : [];

  return {
    date: asString(root.date, fallbackDate),
    summary,
    transactions,
    productRecap
  };
}
