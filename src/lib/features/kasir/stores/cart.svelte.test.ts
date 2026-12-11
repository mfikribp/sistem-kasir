import { beforeEach, describe, expect, it } from 'vitest';
import type { KasirProduct } from '../types';
import { cart } from './cart.svelte';

function product(overrides: Partial<KasirProduct> = {}): KasirProduct {
  return {
    id: 'p1',
    name: 'Kabel',
    sku: null,
    unit: 'pcs',
    allowDecimal: false,
    price: 12500,
    stockMilli: 5000,
    thumbUrl: null,
    ...overrides
  };
}

describe('cart (pembungkus reaktif)', () => {
  beforeEach(() => cart.clear());

  it('mulai kosong', () => {
    expect(cart.count).toBe(0);
    expect(cart.total).toBe(0);
  });

  it('add menambah baris dan total ikut berubah', () => {
    expect(cart.add(product(), '2')).toBeNull();
    expect(cart.count).toBe(1);
    expect(cart.total).toBe(25000);
  });

  it('barang yang sama digabung', () => {
    cart.add(product(), '1');
    cart.add(product(), '2');
    expect(cart.count).toBe(1);
    expect(cart.items[0]?.qtyMilli).toBe(3000);
    expect(cart.total).toBe(37500);
  });

  it('add gagal mengembalikan kode error dan keranjang tidak berubah', () => {
    expect(cart.add(product({ stockMilli: 0 }), '1')).toBe('OUT_OF_STOCK');
    expect(cart.count).toBe(0);
  });

  it('setQty mengganti jumlah; bila ditolak, jumlah lama tetap', () => {
    cart.add(product(), '2');
    expect(cart.setQty('p1', '4')).toBeNull();
    expect(cart.total).toBe(50000);
    expect(cart.setQty('p1', '9')).toBe('EXCEEDS_STOCK');
    expect(cart.items[0]?.qtyMilli).toBe(4000);
  });

  it('remove dan clear mengosongkan keranjang', () => {
    cart.add(product(), '1');
    cart.add(product({ id: 'p2', name: 'Baterai' }), '1');
    cart.remove('p1');
    expect(cart.count).toBe(1);
    cart.clear();
    expect(cart.count).toBe(0);
    expect(cart.total).toBe(0);
  });
});
