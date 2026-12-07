/**
 * Pemetaan error ke pesan Indonesia.
 * Fungsi database melempar kode teks stabil di `error.message` (DATABASE.md bagian 5).
 * Kode baris impor (import_products) ikut ada di sini.
 */

export const ERROR_MESSAGES = {
  // checkout, void_transaction, adjust_stock
  NOT_AUTHENTICATED: 'Sesi berakhir, silakan login lagi',
  EMPTY_CART: 'Keranjang masih kosong',
  INVALID_QTY: 'Jumlah tidak valid',
  QTY_NOT_INTEGER: 'Jumlah tidak valid: barang satuan pcs harus bilangan bulat',
  PRODUCT_NOT_FOUND: 'Barang tidak tersedia',
  PRODUCT_INACTIVE: 'Barang tidak tersedia',
  INSUFFICIENT_STOCK: 'Stok tidak cukup',
  INVALID_PAYMENT_METHOD: 'Metode pembayaran tidak dikenal',
  AMOUNT_REQUIRED: 'Uang diterima belum cukup',
  AMOUNT_TOO_LOW: 'Uang diterima belum cukup',
  INVALID_PAYMENT: 'Pembayaran non tunai tidak boleh mengisi uang diterima',
  REASON_REQUIRED: 'Alasan wajib diisi',
  TRANSACTION_NOT_FOUND: 'Transaksi tidak ditemukan',
  ALREADY_VOIDED: 'Transaksi sudah dibatalkan',
  INVALID_REASON: 'Alasan stok tidak dikenal',
  STOCK_NEGATIVE: 'Stok tidak boleh menjadi negatif',
  // baris impor
  NAME_REQUIRED: 'Nama barang wajib diisi',
  INVALID_UNIT: 'Satuan harus pcs atau meter',
  INVALID_PRICE: 'Harga tidak valid',
  INVALID_STOCK: 'Stok awal tidak valid',
  SKU_EXISTS: 'SKU sudah dipakai barang lain',
  DUPLICATE_SKU_IN_FILE: 'SKU ganda di dalam file'
} as const satisfies Record<string, string>;

export type KnownErrorCode = keyof typeof ERROR_MESSAGES;

export const MSG_NETWORK = 'Tidak ada koneksi. Periksa internet lalu coba lagi.';
export const MSG_UNKNOWN = 'Terjadi kesalahan. Coba lagi.';
export const MSG_LOGIN_FAILED = 'Username atau password salah';

export function isKnownErrorCode(code: string): code is KnownErrorCode {
  return Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, code);
}

function readString(err: unknown, key: string): string | null {
  if (typeof err === 'object' && err !== null && key in err) {
    const value = (err as Record<string, unknown>)[key];
    return typeof value === 'string' ? value : null;
  }
  return null;
}

/**
 * Ambil kode teks dari error RPC ("INSUFFICIENT_STOCK"), atau `null` bila bukan kode kita.
 * Menerima string, `Error`, atau objek error Supabase ({ message, details, code }).
 */
export function getErrorCode(err: unknown): string | null {
  const message = typeof err === 'string' ? err : readString(err, 'message');
  if (message !== null && /^[A-Z][A-Z0-9_]+$/.test(message.trim())) {
    return message.trim();
  }
  return null;
}

/** Benar bila error berasal dari jaringan putus / gagal menghubungi server. */
export function isNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const message = typeof err === 'string' ? err : (readString(err, 'message') ?? '');
  if (
    /failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(message)
  ) {
    return true;
  }
  return readString(err, 'name') === 'AuthRetryableFetchError';
}

/** Pesan Indonesia untuk ditampilkan ke pengguna. Urutan: jaringan, kode kita, kasus umum, cadangan. */
export function getErrorMessage(err: unknown, fallback: string = MSG_UNKNOWN): string {
  if (isNetworkError(err)) return MSG_NETWORK;

  const code = getErrorCode(err);
  if (code !== null && isKnownErrorCode(code)) return ERROR_MESSAGES[code];

  // Pelanggaran unique di Postgres. Satu-satunya kolom unique yang bisa disentuh klien: products.sku.
  if (readString(err, 'code') === '23505') return ERROR_MESSAGES.SKU_EXISTS;

  const message = typeof err === 'string' ? err : (readString(err, 'message') ?? '');
  if (/jwt expired/i.test(message) || readString(err, 'code') === 'PGRST301') {
    return ERROR_MESSAGES.NOT_AUTHENTICATED;
  }
  // Login: jangan bedakan username salah dan password salah (SECURITY.md).
  if (/invalid login credentials/i.test(message)) return MSG_LOGIN_FAILED;

  return fallback;
}
