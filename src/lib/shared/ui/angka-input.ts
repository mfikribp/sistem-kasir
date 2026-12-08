/**
 * Logika murni pembersih ketikan untuk InputAngka (tanpa Svelte, tanpa $env).
 * Parsing dan format tetap lewat qty.ts dan money.ts.
 *
 * Aturan: ketikan yang tidak valid DITOLAK dengan mengembalikan `previous`
 * (teks sebelum ketikan itu), jadi nilai tidak berubah diam-diam.
 */
import { formatRupiah } from '../utils/money';

/** qty.ts menolak bagian bulat lebih dari 9 digit (numeric(12,3)). */
export const MAX_QTY_INT_DIGITS = 9;
export const MAX_QTY_DECIMALS = 3;
/** 999.999.999.999 masih aman sebagai bilangan bulat JavaScript. */
export const MAX_RUPIAH_DIGITS = 12;

/**
 * Bersihkan ketikan jumlah. Titik otomatis menjadi koma.
 * "0.4" -> "0,4" ; "007" -> "7" ; ",5" -> "0,5" ; "0,4567" -> previous.
 * Bila `allowDecimal` false (satuan pcs), koma ditolak.
 */
export function normalizeQtyInput(
  raw: string,
  previous: string,
  options: { allowDecimal: boolean }
): string {
  const text = raw.replace(/\./g, ',').replace(/[^\d,]/g, '');
  const parts = text.split(',');

  if (parts.length > 2) return previous;

  const intRaw = parts[0] ?? '';
  const decPart = parts[1] ?? '';
  const hasComma = parts.length === 2;

  if (hasComma && !options.allowDecimal) return previous;
  if (intRaw.length > MAX_QTY_INT_DIGITS || decPart.length > MAX_QTY_DECIMALS) return previous;

  const intPart = intRaw.replace(/^0+(?=\d)/, '');
  if (!hasComma) return intPart;
  return `${intPart === '' ? '0' : intPart},${decPart}`;
}

/**
 * Bersihkan ketikan rupiah: hanya angka, ditampilkan dengan titik ribuan.
 * "12500" -> "12.500" ; "Rp 12.500" -> "12.500" ; "12,5" -> previous.
 */
export function normalizeRupiahInput(raw: string, previous: string): string {
  if (raw.includes(',')) return previous;

  const digits = raw.replace(/\D/g, '');
  if (digits.length > MAX_RUPIAH_DIGITS) return previous;
  if (digits === '') return '';

  const trimmed = digits.replace(/^0+(?=\d)/, '');
  return formatRupiah(Number(trimmed)).slice(2);
}
