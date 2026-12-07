import { describe, expect, it } from 'vitest';
import { changeFor, formatRupiah, parseRupiah, subtotalPreview, sumRupiah } from './money';

describe('formatRupiah', () => {
  it('memformat dengan titik ribuan', () => {
    expect(formatRupiah(12500)).toBe('Rp12.500');
    expect(formatRupiah(0)).toBe('Rp0');
    expect(formatRupiah(999)).toBe('Rp999');
    expect(formatRupiah(1000)).toBe('Rp1.000');
    expect(formatRupiah(1250000)).toBe('Rp1.250.000');
  });

  it('menangani negatif dan bigint', () => {
    expect(formatRupiah(-500)).toBe('-Rp500');
    expect(formatRupiah(12500n)).toBe('Rp12.500');
  });

  it('menolak nilai bukan bilangan bulat', () => {
    expect(() => formatRupiah(12.5)).toThrow();
    expect(() => formatRupiah(Number.NaN)).toThrow();
  });
});

describe('parseRupiah', () => {
  it('membaca angka dengan atau tanpa pemisah', () => {
    expect(parseRupiah('12500')).toBe(12500);
    expect(parseRupiah('12.500')).toBe(12500);
    expect(parseRupiah('Rp12.500')).toBe(12500);
    expect(parseRupiah('Rp 12.500')).toBe(12500);
  });

  it('menolak input tidak valid', () => {
    expect(parseRupiah('')).toBeNull();
    expect(parseRupiah('abc')).toBeNull();
    expect(parseRupiah('12,5')).toBeNull();
    expect(parseRupiah('-5')).toBeNull();
  });
});

describe('subtotalPreview', () => {
  it('13333 x 0,4 = 5333', () => {
    expect(subtotalPreview(13333, 400)).toBe(5333);
  });

  it('5 x 0,1 = 1 (setengah dibulatkan ke atas)', () => {
    expect(subtotalPreview(5, 100)).toBe(1);
  });

  it('pembulatan di sekitar setengah', () => {
    expect(subtotalPreview(1, 500)).toBe(1);
    expect(subtotalPreview(1, 499)).toBe(0);
  });

  it('jumlah bulat dan nol', () => {
    expect(subtotalPreview(12500, 3000)).toBe(37500);
    expect(subtotalPreview(12500, 0)).toBe(0);
  });

  it('tahan nilai besar tanpa galat float', () => {
    expect(subtotalPreview(1_000_000_000, 999_999_999)).toBe(999_999_999_000_000);
  });

  it('menolak masukan tidak valid', () => {
    expect(() => subtotalPreview(-1, 100)).toThrow();
    expect(() => subtotalPreview(100, 0.5)).toThrow();
  });
});

describe('sumRupiah', () => {
  it('menjumlahkan subtotal', () => {
    expect(sumRupiah([5333, 1, 37500])).toBe(42834);
    expect(sumRupiah([])).toBe(0);
  });
});

describe('changeFor', () => {
  it('menghitung kembalian', () => {
    expect(changeFor(5333, 10000)).toBe(4667);
    expect(changeFor(5000, 5000)).toBe(0);
  });

  it('null bila uang kurang', () => {
    expect(changeFor(5000, 4999)).toBeNull();
  });
});
