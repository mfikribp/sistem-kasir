/**
 * Logika murni panel pembayaran kasir (T-204). Tanpa $state, tanpa Supabase.
 * Kembalian di sini hanya PRATINJAU; hasil resmi dihitung ulang di RPC `checkout`.
 */
import { changeFor, formatRupiah, parseRupiah } from '$shared/utils/money';

export type PaymentMethod = 'cash' | 'non_cash';

export interface PaymentConfirmPayload {
  method: PaymentMethod;
  amountReceived: number | null;
}

export type PaymentValidationError =
  'EMPTY_CART' | 'AMOUNT_REQUIRED' | 'INVALID_AMOUNT' | 'AMOUNT_TOO_LOW';

export interface PaymentEvaluation {
  canSubmit: boolean;
  amountReceived: number | null;
  change: number | null;
  shortfall: number | null;
  error: PaymentValidationError | null;
}

/** Pilihan nominal cepat selain uang pas (total belanja). */
export const QUICK_CASH_AMOUNTS = [50_000, 100_000] as const;

/** Ubah angka rupiah menjadi teks untuk InputAngka mode rupiah ("50.000"). */
export function formatQuickCashInput(amount: number): string {
  if (!Number.isSafeInteger(amount) || amount < 0) return '';
  return formatRupiah(amount).slice(2);
}

/** Tambah nominal cepat ke teks uang diterima saat ini ("100.000" + 100000 -> "200.000"). */
export function addQuickCashInput(currentText: string, amount: number): string {
  if (!Number.isSafeInteger(amount) || amount < 0) return currentText;
  const trimmed = currentText.trim();
  const base = trimmed === '' ? 0 : (parseRupiah(trimmed) ?? 0);
  const next = base + amount;
  if (!Number.isSafeInteger(next)) return currentText;
  return formatQuickCashInput(next);
}

/**
 * Hitung status validasi, uang diterima, kembalian, atau kekurangan bayar.
 * Memakai `parseRupiah` dan `changeFor` dari money.ts (BR-04, BR-05).
 */
export function evaluatePayment(
  total: number,
  method: PaymentMethod,
  receivedText: string
): PaymentEvaluation {
  if (!Number.isSafeInteger(total) || total <= 0) {
    return {
      canSubmit: false,
      amountReceived: null,
      change: null,
      shortfall: null,
      error: 'EMPTY_CART'
    };
  }

  if (method === 'non_cash') {
    return {
      canSubmit: true,
      amountReceived: null,
      change: null,
      shortfall: null,
      error: null
    };
  }

  if (receivedText.trim() === '') {
    return {
      canSubmit: false,
      amountReceived: null,
      change: null,
      shortfall: null,
      error: 'AMOUNT_REQUIRED'
    };
  }

  const received = parseRupiah(receivedText);
  if (received === null) {
    return {
      canSubmit: false,
      amountReceived: null,
      change: null,
      shortfall: null,
      error: 'INVALID_AMOUNT'
    };
  }

  const change = changeFor(total, received);
  if (change === null) {
    return {
      canSubmit: false,
      amountReceived: received,
      change: null,
      shortfall: total - received,
      error: 'AMOUNT_TOO_LOW'
    };
  }

  return {
    canSubmit: true,
    amountReceived: received,
    change,
    shortfall: null,
    error: null
  };
}

/** Buat payload siap kirim saat tombol Selesai ditekan, atau null bila tidak valid. */
export function buildPaymentConfirm(
  total: number,
  method: PaymentMethod,
  receivedText: string
): PaymentConfirmPayload | null {
  const result = evaluatePayment(total, method, receivedText);
  if (!result.canSubmit) return null;
  return {
    method,
    amountReceived: result.amountReceived
  };
}

/** Pesan ringkas untuk status pembayaran tidak valid. */
export function paymentErrorMessage(
  error: PaymentValidationError,
  shortfall: number | null = null
): string {
  switch (error) {
    case 'EMPTY_CART':
      return 'Keranjang masih kosong';
    case 'AMOUNT_REQUIRED':
      return 'Masukkan uang diterima';
    case 'INVALID_AMOUNT':
      return 'Nominal uang diterima tidak valid';
    case 'AMOUNT_TOO_LOW':
      return shortfall !== null && Number.isSafeInteger(shortfall) && shortfall > 0
        ? `Uang kurang ${formatRupiah(shortfall)}`
        : 'Uang diterima kurang dari total';
  }
}
