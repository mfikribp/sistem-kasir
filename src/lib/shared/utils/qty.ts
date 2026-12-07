/**
 * Utilitas jumlah barang.
 *
 * Jumlah dihitung sebagai bilangan bulat "per-seribu" (milli) supaya tidak kena galat
 * desimal JavaScript: 0,4 -> 400, 12 -> 12000. Database memakai numeric(12,3).
 * Pemisah desimal di input adalah KOMA. Titik tidak diterima (ambigu dengan pemisah ribuan);
 * komponen InputAngka sebaiknya mengubah "." menjadi "," saat mengetik.
 */

/** numeric(12,3): maksimal 999.999.999,999 */
export const MAX_QTY_MILLI = 999_999_999_999;

export type QtyParseError =
  'EMPTY' | 'INVALID_FORMAT' | 'TOO_MANY_DECIMALS' | 'NOT_INTEGER' | 'NOT_POSITIVE' | 'TOO_LARGE';

export type QtyParseResult = { ok: true; milli: number } | { ok: false; error: QtyParseError };

const QTY_ERROR_MESSAGES: Record<QtyParseError, string> = {
  EMPTY: 'Jumlah belum diisi',
  INVALID_FORMAT: 'Jumlah tidak valid',
  TOO_MANY_DECIMALS: 'Maksimal 3 angka di belakang koma',
  NOT_INTEGER: 'Barang satuan pcs harus bilangan bulat',
  NOT_POSITIVE: 'Jumlah harus lebih dari 0',
  TOO_LARGE: 'Jumlah terlalu besar'
};

export function qtyErrorMessage(error: QtyParseError): string {
  return QTY_ERROR_MESSAGES[error];
}

function fail(error: QtyParseError): QtyParseResult {
  return { ok: false, error };
}

/**
 * Parsing teks jumlah ke per-seribu.
 * "0,4" -> 400 ; "12" -> 12000 ; "0,12345" -> TOO_MANY_DECIMALS ; pcs "0,5" -> NOT_INTEGER.
 */
export function parseQty(input: string, options: { allowDecimal: boolean }): QtyParseResult {
  const text = input.trim();
  if (text === '') return fail('EMPTY');

  const match = /^(\d+)(?:,(\d*))?$/.exec(text);
  if (!match) return fail('INVALID_FORMAT');

  const intPart = match[1] ?? '';
  const decPart = match[2] ?? '';

  if (intPart.length > 9) return fail('TOO_LARGE');
  if (decPart.length > 3) return fail('TOO_MANY_DECIMALS');
  if (!options.allowDecimal && /[1-9]/.test(decPart)) return fail('NOT_INTEGER');

  const milli = Number(intPart) * 1000 + Number(decPart.padEnd(3, '0'));
  if (milli === 0) return fail('NOT_POSITIVE');
  if (milli > MAX_QTY_MILLI) return fail('TOO_LARGE');
  return { ok: true, milli };
}

/** Format per-seribu ke teks dengan koma: 400 -> "0,4", 12000 -> "12", 1250 -> "1,25". */
export function formatQty(milli: number): string {
  if (!Number.isSafeInteger(milli) || milli < 0) {
    throw new RangeError(
      `Jumlah (per-seribu) harus bilangan bulat tidak negatif, diterima: ${milli}`
    );
  }
  const whole = Math.floor(milli / 1000);
  const fraction = String(milli % 1000)
    .padStart(3, '0')
    .replace(/0+$/, '');
  return fraction === '' ? String(whole) : `${whole},${fraction}`;
}

/** Angka dari database (numeric, bisa number atau string) ke per-seribu: 0.4 -> 400. */
export function toMilli(value: number | string): number {
  const parsed = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(parsed)) {
    throw new RangeError(`Jumlah tidak valid: ${value}`);
  }
  return Math.round(parsed * 1000);
}

/** Per-seribu ke angka untuk dikirim ke RPC (JSON): 400 -> 0.4. */
export function fromMilli(milli: number): number {
  if (!Number.isSafeInteger(milli)) {
    throw new RangeError(`Jumlah (per-seribu) harus bilangan bulat, diterima: ${milli}`);
  }
  return milli / 1000;
}

/** Benar bila jumlah melebihi stok (keduanya per-seribu). */
export function exceedsStock(qtyMilli: number, stockMilli: number): boolean {
  return qtyMilli > stockMilli;
}
