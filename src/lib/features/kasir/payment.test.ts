import { describe, expect, it } from 'vitest';
import {
  addQuickCashInput,
  buildPaymentConfirm,
  evaluatePayment,
  formatQuickCashInput,
  paymentErrorMessage,
  QUICK_CASH_AMOUNTS
} from './payment';

describe('evaluatePayment', () => {
  it('tunai uang pas menghasilkan kembalian 0 dan boleh selesai', () => {
    expect(evaluatePayment(25_000, 'cash', '25.000')).toEqual({
      canSubmit: true,
      amountReceived: 25_000,
      change: 0,
      shortfall: null,
      error: null
    });
  });

  it('tunai uang lebih menghitung kembalian dengan benar', () => {
    expect(evaluatePayment(37_500, 'cash', '50.000')).toEqual({
      canSubmit: true,
      amountReceived: 50_000,
      change: 12_500,
      shortfall: null,
      error: null
    });
  });

  it('tunai uang kurang menonaktifkan Selesai dan memberi info kurangnya', () => {
    const result = evaluatePayment(50_000, 'cash', '20.000');
    expect(result).toEqual({
      canSubmit: false,
      amountReceived: 20_000,
      change: null,
      shortfall: 30_000,
      error: 'AMOUNT_TOO_LOW'
    });
    expect(paymentErrorMessage('AMOUNT_TOO_LOW', result.shortfall)).toBe('Uang kurang Rp30.000');
  });

  it('tunai dengan kolom kosong menonaktifkan Selesai', () => {
    expect(evaluatePayment(25_000, 'cash', '')).toEqual({
      canSubmit: false,
      amountReceived: null,
      change: null,
      shortfall: null,
      error: 'AMOUNT_REQUIRED'
    });
    expect(evaluatePayment(25_000, 'cash', '   ').error).toBe('AMOUNT_REQUIRED');
  });

  it('non tunai tidak membutuhkan uang diterima dan tidak ada kembalian', () => {
    expect(evaluatePayment(42_500, 'non_cash', '')).toEqual({
      canSubmit: true,
      amountReceived: null,
      change: null,
      shortfall: null,
      error: null
    });
    expect(evaluatePayment(42_500, 'non_cash', 'abc')).toEqual({
      canSubmit: true,
      amountReceived: null,
      change: null,
      shortfall: null,
      error: null
    });
  });

  it('total 0 atau keranjang kosong tidak bisa dibayar pada tunai maupun non tunai', () => {
    expect(evaluatePayment(0, 'cash', '50.000')).toEqual({
      canSubmit: false,
      amountReceived: null,
      change: null,
      shortfall: null,
      error: 'EMPTY_CART'
    });
    expect(evaluatePayment(0, 'non_cash', '').error).toBe('EMPTY_CART');
  });

  it('nilai tak valid pada total atau uang diterima tidak menghasilkan NaN', () => {
    for (const badTotal of [Number.NaN, -1000, 12.5]) {
      const res = evaluatePayment(badTotal, 'cash', '50.000');
      expect(res.canSubmit).toBe(false);
      expect(res.change).toBeNull();
      expect(res.shortfall).toBeNull();
      expect(res.error).toBe('EMPTY_CART');
    }

    for (const badText of ['12,5', 'abc', '-5000']) {
      const res = evaluatePayment(10_000, 'cash', badText);
      expect(res.canSubmit).toBe(false);
      expect(res.amountReceived).toBeNull();
      expect(res.change).toBeNull();
      expect(res.shortfall).toBeNull();
      expect(res.error).toBe('INVALID_AMOUNT');
    }
  });
});

describe('formatQuickCashInput & QUICK_CASH_AMOUNTS', () => {
  it('menyediakan nominal cepat 50.000, 100.000, dan uang pas sesuai total', () => {
    expect(QUICK_CASH_AMOUNTS).toEqual([50_000, 100_000]);

    const exactText = formatQuickCashInput(27_500);
    expect(exactText).toBe('27.500');
    expect(evaluatePayment(27_500, 'cash', exactText).change).toBe(0);

    const fiftyText = formatQuickCashInput(QUICK_CASH_AMOUNTS[0]);
    expect(fiftyText).toBe('50.000');
    expect(evaluatePayment(27_500, 'cash', fiftyText).change).toBe(22_500);

    const hundredText = formatQuickCashInput(QUICK_CASH_AMOUNTS[1]);
    expect(hundredText).toBe('100.000');
    expect(evaluatePayment(27_500, 'cash', hundredText).change).toBe(72_500);

    expect(formatQuickCashInput(Number.NaN)).toBe('');
    expect(formatQuickCashInput(-1)).toBe('');
  });
});

describe('addQuickCashInput', () => {
  it('menambah nominal cepat ke input kosong maupun yang sudah terisi', () => {
    const first = addQuickCashInput('', 100_000);
    expect(first).toBe('100.000');

    const second = addQuickCashInput(first, 100_000);
    expect(second).toBe('200.000');

    expect(addQuickCashInput(second, 50_000)).toBe('250.000');
  });

  it('menambah nominal cepat ke angka yang diketik manual', () => {
    expect(addQuickCashInput('29.000', 100_000)).toBe('129.000');
    expect(addQuickCashInput('15.000', 50_000)).toBe('65.000');
  });

  it('skenario total Rp129.000: 1x Rp100.000 kurang Rp29.000, 2x kembalian Rp71.000, kosongkan nonaktif', () => {
    const once = addQuickCashInput('', 100_000);
    expect(once).toBe('100.000');
    const evalOnce = evaluatePayment(129_000, 'cash', once);
    expect(evalOnce.canSubmit).toBe(false);
    expect(evalOnce.shortfall).toBe(29_000);
    expect(paymentErrorMessage('AMOUNT_TOO_LOW', evalOnce.shortfall)).toBe('Uang kurang Rp29.000');

    const twice = addQuickCashInput(once, 100_000);
    expect(twice).toBe('200.000');
    const evalTwice = evaluatePayment(129_000, 'cash', twice);
    expect(evalTwice.canSubmit).toBe(true);
    expect(evalTwice.change).toBe(71_000);

    const cleared = evaluatePayment(129_000, 'cash', '');
    expect(cleared.canSubmit).toBe(false);
    expect(cleared.change).toBeNull();
    expect(cleared.error).toBe('AMOUNT_REQUIRED');
  });

  it('nilai tambahan tidak valid mempertahankan teks saat ini', () => {
    expect(addQuickCashInput('50.000', -1)).toBe('50.000');
    expect(addQuickCashInput('50.000', Number.NaN)).toBe('50.000');
  });
});

describe('buildPaymentConfirm', () => {
  it('membentuk payload saat valid dan null saat tidak valid', () => {
    expect(buildPaymentConfirm(25_000, 'cash', '50.000')).toEqual({
      method: 'cash',
      amountReceived: 50_000
    });
    expect(buildPaymentConfirm(25_000, 'non_cash', '')).toEqual({
      method: 'non_cash',
      amountReceived: null
    });
    expect(buildPaymentConfirm(25_000, 'cash', '10.000')).toBeNull();
    expect(buildPaymentConfirm(0, 'non_cash', '')).toBeNull();
  });
});
