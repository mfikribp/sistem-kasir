/**
 * Validasi form barang (T-302). Logika murni, tanpa Svelte dan tanpa Supabase.
 * Aturan selaras constraint tabel `products` (DATABASE.md bagian 2.2); database tetap penjaga terakhir.
 */
import { rupiahErrorMessage } from '$shared/ui/angka-input';
import { ERROR_MESSAGES, MSG_UNKNOWN, getErrorMessage } from '$shared/utils/errors';
import { formatRupiah, parseRupiah } from '$shared/utils/money';
import { MAX_QTY_MILLI, parseQty } from '$shared/utils/qty';
import type { ProductUnit, ProdukFormValues, ProdukItem, ProdukPayload } from './types';

/** Sama dengan `length(btrim(name)) between 1 and 200`; dihitung per karakter, bukan per unit UTF-16. */
export const MAX_NAME_LENGTH = 200;

export const MSG_UNIT_LOCKED = 'Kosongkan stok dulu untuk mengganti satuan';

export type ProdukFormField = 'name' | 'sku' | 'unit' | 'price';
export type ProdukFormErrors = Partial<Record<ProdukFormField, string>>;

export type ProdukValidation =
  { ok: true; payload: ProdukPayload } | { ok: false; errors: ProdukFormErrors };

export interface ValidateOptions {
  /** Diisi saat mengubah barang yang stoknya > 0: satuan tidak boleh berbeda dari ini. */
  unitLockedTo?: ProductUnit;
}

export interface SaveErrorInfo {
  message: string;
  /** Kolom form yang bermasalah, bila bisa ditentukan (SKU ganda). */
  field: 'sku' | null;
}

export function emptyFormValues(): ProdukFormValues {
  return { name: '', sku: '', unit: 'pcs', price: '' };
}

/** Isian form dari barang yang sudah ada (untuk halaman ubah). */
export function valuesFromProduk(item: ProdukItem): ProdukFormValues {
  return {
    name: item.name,
    sku: item.sku ?? '',
    unit: item.unit,
    // "Rp12.500" -> "12.500"
    price: formatRupiah(item.price).slice(2)
  };
}

/**
 * Cek isian form. Sukses mengembalikan payload yang HANYA berisi kolom yang diizinkan hak klien.
 * `allow_decimal` tidak diisi pengguna: true hanya untuk satuan meter (constraint products_pcs_integer).
 */
export function validateProduk(
  values: ProdukFormValues,
  options: ValidateOptions = {}
): ProdukValidation {
  const errors: ProdukFormErrors = {};

  const name = values.name.trim();
  const nameLength = [...name].length;
  if (nameLength === 0) {
    errors.name = 'Nama barang wajib diisi';
  } else if (nameLength > MAX_NAME_LENGTH) {
    errors.name = `Nama maksimal ${MAX_NAME_LENGTH} karakter`;
  }

  // SKU opsional: kosong dikirim sebagai null, bukan string kosong (kolom sku unik).
  const sku = values.sku.trim();

  if (options.unitLockedTo !== undefined && values.unit !== options.unitLockedTo) {
    errors.unit = MSG_UNIT_LOCKED;
  }

  const priceText = values.price.trim();
  const price = priceText === '' ? null : parseRupiah(priceText);
  if (priceText === '') {
    errors.price = 'Harga wajib diisi';
  } else if (price === null) {
    errors.price = rupiahErrorMessage(priceText) || 'Nominal rupiah tidak valid';
  }

  if (Object.keys(errors).length > 0 || price === null) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    payload: {
      name,
      sku: sku === '' ? null : sku,
      unit: values.unit,
      allow_decimal: values.unit === 'meter',
      price
    }
  };
}

export type InitialStockValidation = { ok: true; milli: number } | { ok: false; error: string };

/** Validasi input stok awal opsional saat membuat barang baru (0 / kosong = tanpa adjust_stock). */
export function validateInitialStock(
  rawText: string,
  allowDecimal: boolean
): InitialStockValidation {
  const trimmed = rawText.trim();
  if (trimmed === '' || trimmed === '0' || (allowDecimal && /^0([.,]0{1,3})?$/.test(trimmed))) {
    return { ok: true, milli: 0 };
  }
  const parsed = parseQty(trimmed, { allowDecimal });
  if (!parsed.ok) {
    return {
      ok: false,
      error:
        parsed.error === 'NOT_INTEGER'
          ? 'Stok awal satuan pcs harus bilangan bulat'
          : 'Stok awal tidak valid'
    };
  }
  if (parsed.milli > MAX_QTY_MILLI) {
    return { ok: false, error: 'Stok awal terlalu besar' };
  }
  return { ok: true, milli: parsed.milli };
}

/**
 * Pesan untuk kegagalan simpan. Menerima error mentah Supabase (kode 23505 = SKU ganda)
 * maupun `Error` berpesan Indonesia yang dilempar `api.ts`.
 */
export function mapSaveError(err: unknown): SaveErrorInfo {
  const fallback = err instanceof Error && err.message ? err.message : MSG_UNKNOWN;
  const message = getErrorMessage(err, fallback);
  return { message, field: message === ERROR_MESSAGES.SKU_EXISTS ? 'sku' : null };
}
