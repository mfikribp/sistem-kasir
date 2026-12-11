/**
 * Logika murni riwayat transaksi dan void (T-206). Tanpa $state, tanpa Supabase.
 */
import { addDays, todayJakarta } from '$shared/utils/date';
import { toMilli } from '$shared/utils/qty';
import type { TransactionItemRecord, TransactionRecord } from './types';

export interface ProfileNameJoin {
  display_name: string;
}

export type ProfileJoinValue = ProfileNameJoin | ProfileNameJoin[] | null;

export interface TransactionItemRow {
  id: string;
  product_id: string;
  product_name: string;
  unit: string;
  qty: number | string;
  unit_price: number | string;
  subtotal: number | string;
}

export interface TransactionRow {
  id: string;
  trx_no: number | string;
  created_at: string;
  payment_method: string;
  total: number | string;
  amount_received: number | string | null;
  change_amount: number | string | null;
  status: string;
  voided_at: string | null;
  void_reason: string | null;
  cashier: ProfileJoinValue;
  voider: ProfileJoinValue;
  transaction_items: TransactionItemRow[] | null;
}

export type VoidReasonResult = { ok: true; reason: string } | { ok: false; error: string };

/** Rentang awal-akhir hari ini menurut WIB (UTC+7) sebagai string ISO dengan offset +07:00. */
export function todayWibRange(now: Date = new Date()): {
  date: string;
  startIso: string;
  endIso: string;
} {
  const date = todayJakarta(now);
  const nextDate = addDays(date, 1);
  return {
    date,
    startIso: `${date}T00:00:00+07:00`,
    endIso: `${nextDate}T00:00:00+07:00`
  };
}

/** Alasan void wajib diisi (BR-07); spasi di awal/akhir dibersihkan. */
export function validateVoidReason(raw: string): VoidReasonResult {
  const reason = raw.trim();
  if (reason === '') {
    return { ok: false, error: 'Alasan pembatalan wajib diisi' };
  }
  return { ok: true, reason };
}

function readDisplayName(profile: ProfileJoinValue): string | null {
  if (!profile) return null;
  if (Array.isArray(profile)) return profile[0]?.display_name ?? null;
  return profile.display_name ?? null;
}

function mapTransactionItemRow(row: TransactionItemRow): TransactionItemRecord {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    unit: row.unit === 'meter' ? 'meter' : 'pcs',
    qtyMilli: toMilli(row.qty),
    unitPrice: Number(row.unit_price),
    subtotal: Number(row.subtotal)
  };
}

/** Ubah baris transaksi dari database ke bentuk tampilan aplikasi. */
export function mapTransactionRow(row: TransactionRow): TransactionRecord {
  const items = (row.transaction_items ?? [])
    .map(mapTransactionItemRow)
    .sort((a, b) => a.productName.localeCompare(b.productName, 'id') || a.id.localeCompare(b.id));

  return {
    id: row.id,
    trxNo: Number(row.trx_no),
    createdAt: row.created_at,
    cashierName: readDisplayName(row.cashier) ?? 'Kasir',
    paymentMethod: row.payment_method === 'non_cash' ? 'non_cash' : 'cash',
    total: Number(row.total),
    amountReceived: row.amount_received === null ? null : Number(row.amount_received),
    changeAmount: row.change_amount === null ? null : Number(row.change_amount),
    status: row.status === 'voided' ? 'voided' : 'completed',
    voidedAt: row.voided_at,
    voidedByName: readDisplayName(row.voider),
    voidReason: row.void_reason,
    items
  };
}

/** Ringkasan jumlah transaksi selesai vs dibatalkan pada daftar hari ini. */
export function summarizeTodayHistory(transactions: readonly TransactionRecord[]): {
  completedCount: number;
  voidedCount: number;
} {
  let completedCount = 0;
  let voidedCount = 0;
  for (const trx of transactions) {
    if (trx.status === 'voided') voidedCount += 1;
    else completedCount += 1;
  }
  return { completedCount, voidedCount };
}
