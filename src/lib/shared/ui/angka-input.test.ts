import { describe, expect, it } from 'vitest';
import { normalizeQtyInput, normalizeRupiahInput } from './angka-input';

const decimal = { allowDecimal: true };
const integer = { allowDecimal: false };

describe('normalizeQtyInput', () => {
  it('menerima koma sebagai desimal', () => {
    expect(normalizeQtyInput('0,4', '', decimal)).toBe('0,4');
    expect(normalizeQtyInput('12,5', '', decimal)).toBe('12,5');
  });

  it('mengubah titik menjadi koma', () => {
    expect(normalizeQtyInput('0.4', '', decimal)).toBe('0,4');
  });

  it('menahan koma di ujung saat mengetik', () => {
    expect(normalizeQtyInput('0,', '0', decimal)).toBe('0,');
  });

  it('menambah nol di depan bila diawali koma', () => {
    expect(normalizeQtyInput(',5', '', decimal)).toBe('0,5');
  });

  it('membuang karakter bukan angka', () => {
    expect(normalizeQtyInput('a1b2', '', decimal)).toBe('12');
  });

  it('membuang nol di depan, tetapi menyisakan satu nol', () => {
    expect(normalizeQtyInput('007', '', decimal)).toBe('7');
    expect(normalizeQtyInput('05', '0', decimal)).toBe('5');
    expect(normalizeQtyInput('0', '', decimal)).toBe('0');
  });

  it('menolak lebih dari 3 angka di belakang koma', () => {
    expect(normalizeQtyInput('0,4567', '0,456', decimal)).toBe('0,456');
    expect(normalizeQtyInput('0,456', '0,45', decimal)).toBe('0,456');
  });

  it('menolak koma kedua', () => {
    expect(normalizeQtyInput('1,2,', '1,2', decimal)).toBe('1,2');
  });

  it('menolak bagian bulat lebih dari 9 digit', () => {
    expect(normalizeQtyInput('1234567890', '123456789', decimal)).toBe('123456789');
    expect(normalizeQtyInput('123456789', '12345678', decimal)).toBe('123456789');
  });

  it('mode bilangan bulat menolak koma dan titik', () => {
    expect(normalizeQtyInput('12', '1', integer)).toBe('12');
    expect(normalizeQtyInput('12,', '12', integer)).toBe('12');
    expect(normalizeQtyInput('0.5', '0', integer)).toBe('0');
  });

  it('teks kosong tetap kosong', () => {
    expect(normalizeQtyInput('', '5', decimal)).toBe('');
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

  it('menolak koma (tidak ada desimal pada rupiah)', () => {
    expect(normalizeRupiahInput('12,5', '12')).toBe('12');
  });

  it('menolak lebih dari 12 digit', () => {
    expect(normalizeRupiahInput('1234567890123', '123.456.789.012')).toBe('123.456.789.012');
  });

  it('teks kosong tetap kosong', () => {
    expect(normalizeRupiahInput('', '5')).toBe('');
  });
});
