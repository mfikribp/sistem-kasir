import { describe, expect, it } from 'vitest';
import type { KasirProduct } from '../types';
import type { Cart, CartResult } from './cart';
import {
  addItem,
  cartErrorMessage,
  cartTotal,
  emptyCart,
  itemSubtotal,
  removeItem,
  setQty
} from './cart';

function makeProduct(overrides: Partial<KasirProduct> = {}): KasirProduct {
  return {
    id: 'p1',
    name: 'Pensil',
    sku: null,
    unit: 'pcs',
    allowDecimal: false,
    price: 2500,
    stockMilli: 10_000,
    thumbUrl: null,
    ...overrides
  };
}

function makeMeter(overrides: Partial<KasirProduct> = {}): KasirProduct {
  return makeProduct({
    id: 'k1',
    name: 'Kain',
    unit: 'meter',
    allowDecimal: true,
    price: 13_333,
    stockMilli: 50_000,
    ...overrides
  });
}

function mustOk(result: CartResult): Cart {
  if (!result.ok) throw new Error(`Diharapkan sukses, tapi ditolak: ${result.error}`);
  return result.cart;
}

describe('emptyCart', () => {
  it('kosong dan totalnya 0', () => {
    expect(emptyCart()).toEqual([]);
    expect(cartTotal(emptyCart())).toBe(0);
  });
});

describe('addItem', () => {
  it('menambah barang baru', () => {
    const cart = mustOk(addItem(emptyCart(), makeProduct(), '2'));
    expect(cart).toHaveLength(1);
    expect(cart[0]?.productId).toBe('p1');
    expect(cart[0]?.qtyMilli).toBe(2000);
    expect(cart[0]?.price).toBe(2500);
  });

  it('menggabungkan barang yang sama', () => {
    const product = makeProduct();
    const first = mustOk(addItem(emptyCart(), product, '2'));
    const second = mustOk(addItem(first, product, '3'));
    expect(second).toHaveLength(1);
    expect(second[0]?.qtyMilli).toBe(5000);
  });

  it('menjaga urutan barang yang pertama kali ditambahkan', () => {
    let cart = mustOk(addItem(emptyCart(), makeProduct(), '1'));
    cart = mustOk(addItem(cart, makeMeter(), '1'));
    cart = mustOk(addItem(cart, makeProduct(), '1'));
    expect(cart.map((item) => item.productId)).toEqual(['p1', 'k1']);
  });

  it('tidak mengubah keranjang lama', () => {
    const before = mustOk(addItem(emptyCart(), makeProduct(), '2'));
    addItem(before, makeProduct(), '3');
    expect(before[0]?.qtyMilli).toBe(2000);
  });

  it('menolak jumlah gabungan yang melebihi stok', () => {
    const product = makeProduct({ stockMilli: 5000 });
    const cart = mustOk(addItem(emptyCart(), product, '3'));
    expect(addItem(cart, product, '3')).toEqual({ ok: false, error: 'EXCEEDS_STOCK' });
    expect(cart[0]?.qtyMilli).toBe(3000);
  });

  it('pcs 0,5 ditolak', () => {
    expect(addItem(emptyCart(), makeProduct(), '0,5')).toEqual({
      ok: false,
      error: 'NOT_INTEGER'
    });
  });

  it('meter 0,4 diterima', () => {
    const cart = mustOk(addItem(emptyCart(), makeMeter(), '0,4'));
    expect(cart[0]?.qtyMilli).toBe(400);
  });

  it('meter 0,4567 ditolak (lebih dari 3 desimal)', () => {
    expect(addItem(emptyCart(), makeMeter(), '0,4567')).toEqual({
      ok: false,
      error: 'TOO_MANY_DECIMALS'
    });
  });

  it('jumlah 0, negatif, kosong, dan bukan angka ditolak', () => {
    const product = makeProduct();
    expect(addItem(emptyCart(), product, '0')).toEqual({ ok: false, error: 'NOT_POSITIVE' });
    expect(addItem(emptyCart(), product, '-1')).toEqual({ ok: false, error: 'INVALID_FORMAT' });
    expect(addItem(emptyCart(), product, '')).toEqual({ ok: false, error: 'EMPTY' });
    expect(addItem(emptyCart(), product, 'abc')).toEqual({ ok: false, error: 'INVALID_FORMAT' });
  });

  it('barang stok 0 tidak bisa ditambah', () => {
    expect(addItem(emptyCart(), makeProduct({ stockMilli: 0 }), '1')).toEqual({
      ok: false,
      error: 'OUT_OF_STOCK'
    });
  });

  it('melebihi stok ditolak, tepat sama dengan stok diterima', () => {
    const product = makeProduct({ stockMilli: 3000 });
    expect(addItem(emptyCart(), product, '4')).toEqual({ ok: false, error: 'EXCEEDS_STOCK' });
    expect(mustOk(addItem(emptyCart(), product, '3'))[0]?.qtyMilli).toBe(3000);
  });
});

describe('setQty', () => {
  it('mengganti jumlah', () => {
    const cart = mustOk(addItem(emptyCart(), makeProduct(), '2'));
    const updated = mustOk(setQty(cart, 'p1', '7'));
    expect(updated[0]?.qtyMilli).toBe(7000);
  });

  it('barang tidak ada di keranjang', () => {
    expect(setQty(emptyCart(), 'x', '1')).toEqual({ ok: false, error: 'ITEM_NOT_FOUND' });
  });

  it('melebihi stok ditolak dan keranjang tetap', () => {
    const cart = mustOk(addItem(emptyCart(), makeProduct({ stockMilli: 5000 }), '2'));
    expect(setQty(cart, 'p1', '6')).toEqual({ ok: false, error: 'EXCEEDS_STOCK' });
    expect(cart[0]?.qtyMilli).toBe(2000);
  });

  it('memakai aturan satuan barang itu', () => {
    const cart = mustOk(addItem(emptyCart(), makeProduct(), '2'));
    expect(setQty(cart, 'p1', '1,5')).toEqual({ ok: false, error: 'NOT_INTEGER' });
    const meterCart = mustOk(addItem(emptyCart(), makeMeter(), '1'));
    expect(mustOk(setQty(meterCart, 'k1', '1,5'))[0]?.qtyMilli).toBe(1500);
  });

  it('jumlah 0 ditolak', () => {
    const cart = mustOk(addItem(emptyCart(), makeProduct(), '2'));
    expect(setQty(cart, 'p1', '0')).toEqual({ ok: false, error: 'NOT_POSITIVE' });
  });
});

describe('removeItem', () => {
  it('menghapus barang', () => {
    let cart = mustOk(addItem(emptyCart(), makeProduct(), '1'));
    cart = mustOk(addItem(cart, makeMeter(), '1'));
    expect(removeItem(cart, 'p1').map((item) => item.productId)).toEqual(['k1']);
  });

  it('id yang tidak ada tidak mengubah isi', () => {
    const cart = mustOk(addItem(emptyCart(), makeProduct(), '1'));
    expect(removeItem(cart, 'x')).toEqual(cart);
  });
});

describe('subtotal dan total pratinjau', () => {
  it('13333 x 0,4 = 5333', () => {
    const cart = mustOk(addItem(emptyCart(), makeMeter(), '0,4'));
    expect(cart[0] && itemSubtotal(cart[0])).toBe(5333);
  });

  it('5 x 0,1 = 1 (setengah dibulatkan ke atas)', () => {
    const cart = mustOk(addItem(emptyCart(), makeMeter({ id: 'k2', price: 5 }), '0,1'));
    expect(cart[0] && itemSubtotal(cart[0])).toBe(1);
  });

  it('total = jumlah subtotal yang sudah dibulatkan per baris', () => {
    let cart = mustOk(addItem(emptyCart(), makeMeter(), '0,4'));
    cart = mustOk(addItem(cart, makeMeter({ id: 'k2', price: 5 }), '0,1'));
    cart = mustOk(addItem(cart, makeProduct(), '2'));
    expect(cartTotal(cart)).toBe(5333 + 1 + 5000);
  });

  it('total ikut berubah setelah ubah jumlah dan hapus', () => {
    let cart = mustOk(addItem(emptyCart(), makeProduct(), '2'));
    cart = mustOk(addItem(cart, makeMeter(), '0,4'));
    cart = mustOk(setQty(cart, 'p1', '3'));
    expect(cartTotal(cart)).toBe(7500 + 5333);
    expect(cartTotal(removeItem(cart, 'k1'))).toBe(7500);
  });
});

describe('cartErrorMessage', () => {
  it('pesan untuk error keranjang', () => {
    expect(cartErrorMessage('OUT_OF_STOCK')).toBe('Stok habis');
    expect(cartErrorMessage('EXCEEDS_STOCK')).toBe('Jumlah melebihi stok');
    expect(cartErrorMessage('ITEM_NOT_FOUND')).toBe('Barang tidak ada di keranjang');
  });

  it('error jumlah memakai pesan dari qty.ts', () => {
    expect(cartErrorMessage('NOT_INTEGER')).toBe('Barang satuan pcs harus bilangan bulat');
  });
});
