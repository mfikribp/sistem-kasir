/**
 * Logika murni pembersih ketikan untuk InputAngka (tanpa Svelte, tanpa $env).
 * Parsing dan format tetap lewat qty.ts dan money.ts.
 *
 * Aturan: ketikan yang tidak valid DITOLAK dengan mengembalikan `previous`
 * (teks sebelum ketikan itu), jadi nilai tidak berubah diam-diam.
 */
import { formatRupiah, parseRupiah } from '../utils/money';

/** qty.ts menolak bagian bulat lebih dari 9 digit (numeric(12,3)). */
export const MAX_QTY_INT_DIGITS = 9;
export const MAX_QTY_DECIMALS = 3;
/** 999.999.999.999 masih aman sebagai bilangan bulat JavaScript. */
export const MAX_RUPIAH_DIGITS = 12;

/**
 * Bersihkan ketikan jumlah. Titik otomatis menjadi koma.
 * "0.4" -> "0,4" ; "007" -> "7" ; ",5" -> "0,5" ; "0,4567" -> previous.
 * Koma juga dibiarkan untuk pcs, karena membuangnya mengubah "0,5" menjadi "5".
 * Desimal pada pcs ditolak oleh parseQty.
 */
export function normalizeQtyInput(raw: string, previous: string): string {
  const text = raw.replace(/\./g, ',').replace(/[^\d,]/g, '');
  const parts = text.split(',');

  if (parts.length > 2) return previous;

  const intRaw = parts[0] ?? '';
  const decPart = parts[1] ?? '';
  const hasComma = parts.length === 2;

  if (intRaw.length > MAX_QTY_INT_DIGITS || decPart.length > MAX_QTY_DECIMALS) return previous;

  const intPart = intRaw.replace(/^0+(?=\d)/, '');
  if (!hasComma) return intPart;
  return `${intPart === '' ? '0' : intPart},${decPart}`;
}

/**
 * Bersihkan ketikan rupiah: bilangan bulat ditampilkan dengan titik ribuan.
 * Koma tetap dipertahankan (maksimal 1) agar "12,5" tidak diam-diam berubah menjadi "125";
 * nilai berkoma ditolak oleh `parseRupiah` dan `rupiahErrorMessage`.
 * "12500" -> "12.500" ; "Rp 12.500" -> "12.500" ; ",5" -> "0,5" ; "12,5," -> previous.
 */
export function normalizeRupiahInput(raw: string, previous: string): string {
  const cleaned = raw.replace(/[^\d,]/g, '');
  const parts = cleaned.split(',');
  if (parts.length > 2) return previous;

  const intRaw = parts[0] ?? '';
  const decPart = parts[1] ?? '';
  const hasComma = parts.length === 2;

  if (intRaw.length > MAX_RUPIAH_DIGITS) return previous;
  if (intRaw.length + decPart.length > MAX_RUPIAH_DIGITS) return previous;
  if (!hasComma && intRaw === '') return '';

  const intFormatted =
    intRaw === '' ? '0' : formatRupiah(Number(intRaw.replace(/^0+(?=\d)/, ''))).slice(2);

  return hasComma ? `${intFormatted},${decPart}` : intFormatted;
}

/** Pesan error untuk teks rupiah yang tidak valid; string kosong bila kosong atau valid. */
export function rupiahErrorMessage(text: string): string {
  if (text === '') return '';
  if (text.includes(',')) return 'Nominal rupiah harus bilangan bulat (tanpa koma)';
  return parseRupiah(text) === null ? 'Nominal rupiah tidak valid' : '';
}
