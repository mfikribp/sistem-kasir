import { describe, expect, it } from 'vitest';
import {
  ERROR_MESSAGES,
  MSG_LOGIN_FAILED,
  MSG_NETWORK,
  MSG_UNKNOWN,
  getErrorCode,
  getErrorMessage,
  isKnownErrorCode,
  isNetworkError
} from './errors';

// Seluruh kode di DATABASE.md bagian 5.
const DB_CODES = [
  'NOT_AUTHENTICATED',
  'EMPTY_CART',
  'INVALID_QTY',
  'QTY_NOT_INTEGER',
  'PRODUCT_NOT_FOUND',
  'PRODUCT_INACTIVE',
  'INSUFFICIENT_STOCK',
  'INVALID_PAYMENT_METHOD',
  'AMOUNT_REQUIRED',
  'AMOUNT_TOO_LOW',
  'INVALID_PAYMENT',
  'REASON_REQUIRED',
  'TRANSACTION_NOT_FOUND',
  'ALREADY_VOIDED',
  'INVALID_REASON',
  'STOCK_NEGATIVE'
];

const IMPORT_CODES = [
  'NAME_REQUIRED',
  'INVALID_UNIT',
  'INVALID_PRICE',
  'INVALID_STOCK',
  'SKU_EXISTS',
  'DUPLICATE_SKU_IN_FILE'
];

describe('ERROR_MESSAGES', () => {
  it('memuat semua kode database dan kode baris impor', () => {
    for (const code of [...DB_CODES, ...IMPORT_CODES]) {
      expect(isKnownErrorCode(code)).toBe(true);
    }
  });

  it('pesan sesuai ARCHITECTURE bagian 10', () => {
    expect(ERROR_MESSAGES.NOT_AUTHENTICATED).toBe('Sesi berakhir, silakan login lagi');
    expect(ERROR_MESSAGES.EMPTY_CART).toBe('Keranjang masih kosong');
    expect(ERROR_MESSAGES.INVALID_QTY).toBe('Jumlah tidak valid');
    expect(ERROR_MESSAGES.PRODUCT_NOT_FOUND).toBe('Barang tidak tersedia');
    expect(ERROR_MESSAGES.PRODUCT_INACTIVE).toBe('Barang tidak tersedia');
    expect(ERROR_MESSAGES.INSUFFICIENT_STOCK).toBe('Stok tidak cukup');
    expect(ERROR_MESSAGES.AMOUNT_REQUIRED).toBe('Uang diterima belum cukup');
    expect(ERROR_MESSAGES.AMOUNT_TOO_LOW).toBe('Uang diterima belum cukup');
    expect(ERROR_MESSAGES.REASON_REQUIRED).toBe('Alasan wajib diisi');
    expect(ERROR_MESSAGES.ALREADY_VOIDED).toBe('Transaksi sudah dibatalkan');
  });
});

describe('getErrorCode', () => {
  it('membaca kode dari objek error, Error, dan string', () => {
    expect(getErrorCode({ message: 'INSUFFICIENT_STOCK', details: 'x', code: 'P0001' })).toBe(
      'INSUFFICIENT_STOCK'
    );
    expect(getErrorCode(new Error('EMPTY_CART'))).toBe('EMPTY_CART');
    expect(getErrorCode('ALREADY_VOIDED')).toBe('ALREADY_VOIDED');
  });

  it('null bila bukan kode kita', () => {
    expect(getErrorCode({ message: 'Something went wrong' })).toBeNull();
    expect(getErrorCode(null)).toBeNull();
    expect(getErrorCode(42)).toBeNull();
  });
});

describe('isNetworkError', () => {
  it('mengenali kegagalan jaringan', () => {
    expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isNetworkError({ message: 'TypeError: Failed to fetch' })).toBe(true);
    expect(isNetworkError({ name: 'AuthRetryableFetchError', message: 'x' })).toBe(true);
    expect(isNetworkError({ message: 'Load failed' })).toBe(true);
  });

  it('bukan jaringan untuk kode database', () => {
    expect(isNetworkError({ message: 'INSUFFICIENT_STOCK' })).toBe(false);
  });
});

describe('getErrorMessage', () => {
  it('memetakan kode database ke pesan Indonesia', () => {
    expect(getErrorMessage({ message: 'INSUFFICIENT_STOCK' })).toBe('Stok tidak cukup');
    expect(getErrorMessage({ message: 'AMOUNT_TOO_LOW' })).toBe('Uang diterima belum cukup');
    expect(getErrorMessage({ message: 'ALREADY_VOIDED' })).toBe('Transaksi sudah dibatalkan');
  });

  it('jaringan putus menampilkan Tidak ada koneksi', () => {
    expect(getErrorMessage(new TypeError('Failed to fetch'))).toBe(MSG_NETWORK);
    expect(MSG_NETWORK.startsWith('Tidak ada koneksi')).toBe(true);
  });

  it('SKU ganda dari Postgres (23505)', () => {
    expect(getErrorMessage({ code: '23505', message: 'duplicate key value' })).toBe(
      ERROR_MESSAGES.SKU_EXISTS
    );
  });

  it('sesi kedaluwarsa', () => {
    expect(getErrorMessage({ message: 'JWT expired', code: 'PGRST301' })).toBe(
      ERROR_MESSAGES.NOT_AUTHENTICATED
    );
  });

  it('login gagal tidak membedakan username dan password', () => {
    expect(getErrorMessage({ message: 'Invalid login credentials' })).toBe(MSG_LOGIN_FAILED);
  });

  it('error tak dikenal memakai pesan cadangan', () => {
    expect(getErrorMessage({ message: 'weird' })).toBe(MSG_UNKNOWN);
    expect(getErrorMessage(undefined)).toBe(MSG_UNKNOWN);
    expect(getErrorMessage({ message: 'weird' }, 'Gagal memuat')).toBe('Gagal memuat');
  });
});
