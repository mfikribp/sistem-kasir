/**
 * Logika murni riwayat pergerakan stok barang (T-305). Tanpa $state, tanpa Supabase.
 */
import { formatQty, toMilli } from '$shared/utils/qty';
import type { ProductUnit } from './types';

export type StockMovementReason =
  'restock' | 'correction' | 'damaged_lost' | 'sale' | 'void_return' | 'initial_import';

export interface ProfileNameJoin {
  display_name: string;
}

export type ProfileJoinValue = ProfileNameJoin | ProfileNameJoin[] | null;

export interface StockMovementRow {
  id: string;
  product_id: string;
  delta: number | string;
  stock_after: number | string;
  reason: string;
  note: string | null;
  transaction_id: string | null;
  created_at: string;
  creator: ProfileJoinValue;
}

export interface StockMovementItem {
  id: string;
  productId: string;
  deltaMilli: number;
  stockAfterMilli: number;
  reason: StockMovementReason;
  note: string | null;
  transactionId: string | null;
  createdAt: string;
  createdByName: string;
}

export interface StockMovementPage {
  items: StockMovementItem[];
  hasMore: boolean;
}

const REASON_LABELS: Record<StockMovementReason, string> = {
  restock: 'Tambah stok',
  correction: 'Koreksi',
  damaged_lost: 'Rusak/hilang',
  sale: 'Penjualan',
  void_return: 'Pembatalan transaksi',
  initial_import: 'Stok awal/impor'
};

function isKnownReason(reason: string): reason is StockMovementReason {
  return Object.prototype.hasOwnProperty.call(REASON_LABELS, reason);
}

/** Label Indonesia untuk alasan pergerakan stok sesuai DATABASE.md bagian 2.5. */
export function movementReasonLabel(reason: string): string {
  return isKnownReason(reason) ? REASON_LABELS[reason] : reason;
}

/** Format perubahan stok dengan tanda `+` atau `-`: +5 pcs / -0,4 meter. */
export function formatDeltaMilli(deltaMilli: number, unit: ProductUnit): string {
  const absMilli = Math.abs(deltaMilli);
  const sign = deltaMilli >= 0 ? '+' : '-';
  return `${sign}${formatQty(absMilli)} ${unit}`;
}

function readDisplayName(profile: ProfileJoinValue): string | null {
  if (!profile) return null;
  if (Array.isArray(profile)) return profile[0]?.display_name ?? null;
  return profile.display_name ?? null;
}

/** Ubah baris mentah `stock_movements` menjadi item tampilan riwayat stok. */
export function mapStockMovementRow(row: StockMovementRow): StockMovementItem {
  return {
    id: row.id,
    productId: row.product_id,
    deltaMilli: toMilli(row.delta),
    stockAfterMilli: toMilli(row.stock_after),
    reason: isKnownReason(row.reason) ? row.reason : 'correction',
    note: row.note,
    transactionId: row.transaction_id,
    createdAt: row.created_at,
    createdByName: readDisplayName(row.creator) ?? 'Staf'
  };
}
