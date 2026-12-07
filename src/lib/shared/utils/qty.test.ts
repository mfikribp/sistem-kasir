import { describe, expect, it } from 'vitest';
import { exceedsStock, formatQty, fromMilli, parseQty, qtyErrorMessage, toMilli } from './qty';

describe('parseQty (meter, desimal boleh)', () => {
  const opt = { allowDecimal: true };

  it('menerima koma sebagai pemisah desimal', () => {
    expect(parseQty('0,4', opt)).toEqual({ ok: true, milli: 400 });
    expect(parseQty('1,25', opt)).toEqual({ ok: true, milli: 1250 });
    expect(parseQty('0,001', opt)).toEqual({ ok: true, milli: 1 });
    expect(parseQty('12', opt)).toEqual({ ok: true, milli: 12000 });
    expect(parseQty('  2,5 ', opt)).toEqual({ ok: true, milli: 2500 });
  });

  it('menolak lebih dari 3 desimal', () => {
    expect(parseQty('0,1234', opt)).toEqual({ ok: false, error: 'TOO_MANY_DECIMALS' });
  });

  it('menolak nol, kosong, dan format salah', () => {
    expect(parseQty('0', opt)).toEqual({ ok: false, error: 'NOT_POSITIVE' });
    expect(parseQty('0,000', opt)).toEqual({ ok: false, error: 'NOT_POSITIVE' });
    expect(parseQty('', opt)).toEqual({ ok: false, error: 'EMPTY' });
    expect(parseQty('abc', opt)).toEqual({ ok: false, error: 'INVALID_FORMAT' });
    expect(parseQty('0.4', opt)).toEqual({ ok: false, error: 'INVALID_FORMAT' });
    expect(parseQty('-1', opt)).toEqual({ ok: false, error: 'INVALID_FORMAT' });
    expect(parseQty('1,2,3', opt)).toEqual({ ok: false, error: 'INVALID_FORMAT' });
  });

  it('menolak jumlah melebihi numeric(12,3)', () => {
    expect(parseQty('1000000000', opt)).toEqual({ ok: false, error: 'TOO_LARGE' });
    expect(parseQty('999999999,999', opt)).toEqual({ ok: true, milli: 999_999_999_999 });
  });
});

describe('parseQty (pcs, harus bulat)', () => {
  const opt = { allowDecimal: false };

  it('menerima bilangan bulat', () => {
    expect(parseQty('3', opt)).toEqual({ ok: true, milli: 3000 });
  });

  it('menolak desimal bukan nol', () => {
    expect(parseQty('0,5', opt)).toEqual({ ok: false, error: 'NOT_INTEGER' });
    expect(parseQty('2,5', opt)).toEqual({ ok: false, error: 'NOT_INTEGER' });
  });
});

describe('formatQty', () => {
  it('memformat dengan koma dan membuang nol di belakang', () => {
    expect(formatQty(400)).toBe('0,4');
    expect(formatQty(12000)).toBe('12');
    expect(formatQty(1250)).toBe('1,25');
    expect(formatQty(1)).toBe('0,001');
    expect(formatQty(0)).toBe('0');
  });

  it('menolak nilai tidak valid', () => {
    expect(() => formatQty(0.5)).toThrow();
    expect(() => formatQty(-1)).toThrow();
  });
});

describe('toMilli / fromMilli', () => {
  it('mengubah angka database ke per-seribu tanpa galat float', () => {
    expect(toMilli(0.4)).toBe(400);
    expect(toMilli('12.400')).toBe(12400);
    expect(toMilli(1.005)).toBe(1005);
    expect(toMilli(0.1 + 0.2)).toBe(300);
  });

  it('mengubah per-seribu ke angka untuk RPC', () => {
    expect(fromMilli(400)).toBe(0.4);
    expect(fromMilli(12400)).toBe(12.4);
    expect(fromMilli(1)).toBe(0.001);
  });

  it('menolak nilai tidak valid', () => {
    expect(() => toMilli(Number.NaN)).toThrow();
    expect(() => fromMilli(0.5)).toThrow();
  });
});

describe('exceedsStock', () => {
  it('membandingkan jumlah dengan stok', () => {
    expect(exceedsStock(1001, 1000)).toBe(true);
    expect(exceedsStock(1000, 1000)).toBe(false);
  });
});

describe('qtyErrorMessage', () => {
  it('memberi pesan Indonesia', () => {
    expect(qtyErrorMessage('TOO_MANY_DECIMALS')).toBe('Maksimal 3 angka di belakang koma');
  });
});
