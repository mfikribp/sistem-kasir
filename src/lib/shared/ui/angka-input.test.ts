import { describe, expect, it } from 'vitest';
import { parseRupiah } from '../utils/money';
import { parseQty } from '../utils/qty';
import { normalizeQtyInput, normalizeRupiahInput, rupiahErrorMessage } from './angka-input';

describe('normalizeQtyInput', () => {
  it('menerima koma sebagai desimal', () => {
    expect(normalizeQtyInput('0,4', '')).toBe('0,4');
    expect(normalizeQtyInput('12,5', '')).toBe('12,5');
  });

  it('mengubah titik menjadi koma', () => {
    expect(normalizeQtyInput('0.4', '')).toBe('0,4');
  });

  it('menahan koma di ujung saat mengetik', () => {
    expect(normalizeQtyInput('0,', '0')).toBe('0,');
  });

  it('menambah nol di depan bila diawali koma', () => {
    expect(normalizeQtyInput(',5', '')).toBe('0,5');
  });

  it('membuang karakter bukan angka', () => {
    expect(normalizeQtyInput('a1b2', '')).toBe('12');
  });

  it('membuang nol di depan, tetapi menyisakan satu nol', () => {
    expect(normalizeQtyInput('007', '')).toBe('7');
    expect(normalizeQtyInput('05', '0')).toBe('5');
    expect(normalizeQtyInput('0', '')).toBe('0');
  });

  it('menolak lebih dari 3 angka di belakang koma', () => {
    expect(normalizeQtyInput('0,4567', '0,456')).toBe('0,456');
    expect(normalizeQtyInput('0,456', '0,45')).toBe('0,456');
  });

  it('menolak koma kedua', () => {
    expect(normalizeQtyInput('1,2,', '1,2')).toBe('1,2');
  });

  it('menolak bagian bulat lebih dari 9 digit', () => {
    expect(normalizeQtyInput('1234567890', '123456789')).toBe('123456789');
    expect(normalizeQtyInput('123456789', '12345678')).toBe('123456789');
  });

  it('mempertahankan koma agar parseQty bisa menolak desimal pcs', () => {
    const typed = normalizeQtyInput('1,5', '1,');
    expect(typed).toBe('1,5');
    expect(parseQty(typed, { allowDecimal: false })).toEqual({ ok: false, error: 'NOT_INTEGER' });
  });

  it('regresi PR #16: pcs 0,5 dan 1,5 ditolak, pcs 3 diterima, meter 0,4 diterima dan 0,4567 ditolak', () => {
    const pcsHalf = normalizeQtyInput('0,5', '0,');
    expect(pcsHalf).toBe('0,5');
    expect(parseQty(pcsHalf, { allowDecimal: false })).toEqual({ ok: false, error: 'NOT_INTEGER' });

    const pcsOneHalf = normalizeQtyInput('1,5', '1,');
    expect(pcsOneHalf).toBe('1,5');
    expect(parseQty(pcsOneHalf, { allowDecimal: false })).toEqual({
      ok: false,
      error: 'NOT_INTEGER'
    });

    const pcsThree = normalizeQtyInput('3', '');
    expect(pcsThree).toBe('3');
    expect(parseQty(pcsThree, { allowDecimal: false })).toEqual({ ok: true, milli: 3000 });

    const meterValid = normalizeQtyInput('0,4', '');
    expect(meterValid).toBe('0,4');
    expect(parseQty(meterValid, { allowDecimal: true })).toEqual({ ok: true, milli: 400 });

    expect(normalizeQtyInput('0,4567', '0,456')).toBe('0,456');
    expect(parseQty('0,4567', { allowDecimal: true })).toEqual({
      ok: false,
      error: 'TOO_MANY_DECIMALS'
    });
  });

  it('teks kosong tetap kosong', () => {
    expect(normalizeQtyInput('', '5')).toBe('');
  });
});

describe('normalizeRupiahInput', () => {
  it('memberi titik ribuan', () => {
    expect(normalizeRupiahInput('12500', '')).toBe('12.500');
    expect(normalizeRupiahInput('1000000', '')).toBe('1.000.000');
  });

  it('membersihkan awalan Rp dan titik yang sudah ada', () => {
    expect(normalizeRupiahInput('Rp 12.500', '')).toBe('12.500');
  });

  it('menangani saat menghapus digit', () => {
    expect(normalizeRupiahInput('12.50', '12.500')).toBe('1.250');
  });

  it('membuang huruf', () => {
    expect(normalizeRupiahInput('a1b', '')).toBe('1');
  });

  it('membuang nol di depan, tetapi nol tunggal tetap', () => {
    expect(normalizeRupiahInput('007', '')).toBe('7');
    expect(normalizeRupiahInput('0', '')).toBe('0');
  });

  it('mempertahankan koma agar tidak diam-diam jadi ratusan dan ditolak parseRupiah', () => {
    expect(normalizeRupiahInput('12,', '12')).toBe('12,');
    const typed = normalizeRupiahInput('12,5', '12,');
    expect(typed).toBe('12,5');
    expect(parseRupiah(typed)).toBeNull();

    expect(normalizeRupiahInput(',5', '')).toBe('0,5');
    expect(parseRupiah('0,5')).toBeNull();

    expect(normalizeRupiahInput('12.500,5', '12.500,')).toBe('12.500,5');
    expect(parseRupiah('12.500,5')).toBeNull();
  });

  it('menolak koma kedua pada rupiah', () => {
    expect(normalizeRupiahInput('12,5,', '12,5')).toBe('12,5');
  });

  it('menolak lebih dari 12 digit', () => {
    expect(normalizeRupiahInput('1234567890123', '123.456.789.012')).toBe('123.456.789.012');
    expect(normalizeRupiahInput('123456789012,5', '123.456.789.012,')).toBe('123.456.789.012,');
  });

  it('teks kosong tetap kosong', () => {
    expect(normalizeRupiahInput('', '5')).toBe('');
  });
});

describe('rupiahErrorMessage', () => {
  it('mengembalikan pesan error hanya untuk teks rupiah tidak valid', () => {
    expect(rupiahErrorMessage('')).toBe('');
    expect(rupiahErrorMessage('0')).toBe('');
    expect(rupiahErrorMessage('12.500')).toBe('');
    expect(rupiahErrorMessage('12,')).toBe('Nominal rupiah harus bilangan bulat (tanpa koma)');
    expect(rupiahErrorMessage('12,5')).toBe('Nominal rupiah harus bilangan bulat (tanpa koma)');
    expect(rupiahErrorMessage('abc')).toBe('Nominal rupiah tidak valid');
  });
});
