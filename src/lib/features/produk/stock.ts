/**
 * Validasi dan konversi perubahan stok barang (T-304). Logika murni, tanpa Svelte dan tanpa Supabase.
 * Pratinjau di sini hanya bantuan tampilan; hasil resmi ditentukan oleh RPC `adjust_stock`.
 */
import { MSG_UNKNOWN, getErrorMessage } from '$shared/utils/errors';
import { MAX_QTY_MILLI, parseQty, qtyErrorMessage } from '$shared/utils/qty';
import type { StockAdjustReason, StockDirection } from './types';

export const MAX_STOCK_NOTE_LENGTH = 500;

export const STOCK_REASONS: readonly { value: StockAdjustReason; label: string }[] = [
  { value: 'restock', label: 'Kulakan / restock' },
  { value: 'correction', label: 'Koreksi stok' },
  { value: 'damaged_lost', label: 'Rusak / hilang' }
];

export interface StockValidationInput {
  currentStockMilli: number;
  allowDecimal: boolean;
  direction: StockDirection;
  qtyText: string;
  reason: StockAdjustReason;
  note: string;
}

export type StockValidationResult =
  | {
      ok: true;
      deltaMilli: number;
      previewMilli: number;
      reason: StockAdjustReason;
      note?: string;
    }
  | {
      ok: false;
      error: string;
      previewMilli: null;
    };

/** Validasi masukan dialog stok selaras dengan aturan RPC `adjust_stock`. */
export function validateStockAdjustment(input: StockValidationInput): StockValidationResult {
  const parsed = parseQty(input.qtyText, { allowDecimal: input.allowDecimal });
  if (!parsed.ok) {
    return { ok: false, error: qtyErrorMessage(parsed.error), previewMilli: null };
  }

  const deltaMilli = input.direction === 'subtract' ? -parsed.milli : parsed.milli;
  const previewMilli = input.currentStockMilli + deltaMilli;

  if (previewMilli < 0) {
    return { ok: false, error: 'Stok tidak boleh menjadi negatif', previewMilli: null };
  }

  if (previewMilli > MAX_QTY_MILLI) {
    return { ok: false, error: qtyErrorMessage('TOO_LARGE'), previewMilli: null };
  }

  const trimmedNote = input.note.trim();
  if ([...trimmedNote].length > MAX_STOCK_NOTE_LENGTH) {
    return {
      ok: false,
      error: `Catatan maksimal ${MAX_STOCK_NOTE_LENGTH} karakter`,
      previewMilli: null
    };
  }

  return {
    ok: true,
    deltaMilli,
    previewMilli,
    reason: input.reason,
    note: trimmedNote === '' ? undefined : trimmedNote
  };
}

/** Hitung pratinjau stok baru (milli) saat mengetik, atau `null` bila masukan belum valid. */
export function previewStockMilli(
  currentStockMilli: number,
  allowDecimal: boolean,
  direction: StockDirection,
  qtyText: string
): number | null {
  if (!Number.isSafeInteger(currentStockMilli) || currentStockMilli < 0) return null;
  const parsed = parseQty(qtyText, { allowDecimal });
  if (!parsed.ok) return null;
  const next =
    direction === 'subtract' ? currentStockMilli - parsed.milli : currentStockMilli + parsed.milli;
  if (next < 0 || next > MAX_QTY_MILLI) return null;
  return next;
}

/** Pesan Indonesia untuk error saat menyimpan perubahan stok. */
export function mapStockError(err: unknown): string {
  const fallback = err instanceof Error && err.message ? err.message : MSG_UNKNOWN;
  return getErrorMessage(err, fallback);
}
