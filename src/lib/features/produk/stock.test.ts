import { describe, expect, it } from 'vitest';
import { ERROR_MESSAGES } from '$shared/utils/errors';
import { MAX_QTY_MILLI } from '$shared/utils/qty';
import {
  MAX_STOCK_NOTE_LENGTH,
  STOCK_REASONS,
  mapStockError,
  previewStockMilli,
  validateStockAdjustment
} from './stock';

describe('validateStockAdjustment', () => {
  it('menerima penambahan dan pengurangan stok pcs bilangan bulat', () => {
    expect(
      validateStockAdjustment({
        currentStockMilli: 5000,
        allowDecimal: false,
        direction: 'add',
        qtyText: '3',
        reason: 'restock',
        note: '  Kiriman pagi  '
      })
    ).toEqual({
      ok: true,
      deltaMilli: 3000,
      previewMilli: 8000,
      reason: 'restock',
      note: 'Kiriman pagi'
    });

    expect(
      validateStockAdjustment({
        currentStockMilli: 5000,
        allowDecimal: false,
        direction: 'subtract',
        qtyText: '5',
        reason: 'damaged_lost',
        note: '   '
      })
    ).toEqual({
      ok: true,
      deltaMilli: -5000,
      previewMilli: 0,
      reason: 'damaged_lost',
      note: undefined
    });
  });

  it('menerima desimal koma pada barang meter dan menolak desimal pada pcs', () => {
    expect(
      validateStockAdjustment({
        currentStockMilli: 1200,
        allowDecimal: true,
        direction: 'add',
        qtyText: '0,4',
        reason: 'correction',
        note: ''
      })
    ).toEqual({
      ok: true,
      deltaMilli: 400,
      previewMilli: 1600,
      reason: 'correction',
      note: undefined
    });

    const pcsDecimal = validateStockAdjustment({
      currentStockMilli: 5000,
      allowDecimal: false,
      direction: 'add',
      qtyText: '0,5',
      reason: 'restock',
      note: ''
    });
    expect(pcsDecimal).toEqual({
      ok: false,
      error: 'Barang satuan pcs harus bilangan bulat',
      previewMilli: null
    });
  });

  it('menolak hasil stok negatif dan nilai nol/kosong/terlalu banyak desimal', () => {
    expect(
      validateStockAdjustment({
        currentStockMilli: 2000,
        allowDecimal: false,
        direction: 'subtract',
        qtyText: '3',
        reason: 'correction',
        note: ''
      })
    ).toEqual({
      ok: false,
      error: ERROR_MESSAGES.STOCK_NEGATIVE,
      previewMilli: null
    });

    expect(
      validateStockAdjustment({
        currentStockMilli: 2000,
        allowDecimal: true,
        direction: 'add',
        qtyText: '0',
        reason: 'restock',
        note: ''
      }).ok
    ).toBe(false);

    expect(
      validateStockAdjustment({
        currentStockMilli: 2000,
        allowDecimal: true,
        direction: 'add',
        qtyText: '0,1234',
        reason: 'restock',
        note: ''
      }).ok
    ).toBe(false);
  });

  it('menolak stok melebihi batas maksimum dan catatan melebihi 500 karakter', () => {
    expect(
      validateStockAdjustment({
        currentStockMilli: MAX_QTY_MILLI,
        allowDecimal: false,
        direction: 'add',
        qtyText: '1',
        reason: 'restock',
        note: ''
      }).ok
    ).toBe(false);

    expect(
      validateStockAdjustment({
        currentStockMilli: 1000,
        allowDecimal: false,
        direction: 'add',
        qtyText: '1',
        reason: 'restock',
        note: 'a'.repeat(MAX_STOCK_NOTE_LENGTH + 1)
      }).ok
    ).toBe(false);
  });
});

describe('previewStockMilli & mapStockError', () => {
  it('menyediakan 3 pilihan alasan dan pratinjau stok aman dari NaN', () => {
    expect(STOCK_REASONS.map((r) => r.value)).toEqual(['restock', 'correction', 'damaged_lost']);
    expect(previewStockMilli(1000, true, 'add', '0,5')).toBe(1500);
    expect(previewStockMilli(1000, false, 'subtract', '2')).toBeNull();
    expect(previewStockMilli(1000, false, 'add', '0,5')).toBeNull();
    expect(previewStockMilli(Number.NaN, false, 'add', '1')).toBeNull();
  });

  it('memetakan kode error RPC ke pesan Indonesia', () => {
    expect(mapStockError({ message: 'STOCK_NEGATIVE' })).toBe(ERROR_MESSAGES.STOCK_NEGATIVE);
    expect(mapStockError({ message: 'QTY_NOT_INTEGER' })).toBe(ERROR_MESSAGES.QTY_NOT_INTEGER);
    expect(mapStockError(new Error('Gagal khusus'))).toBe('Gagal khusus');
  });
});
