import { describe, expect, it } from 'vitest';
import {
  CheckoutApiError,
  buildCheckoutItems,
  mapCheckoutResponse,
  shouldRefreshProducts,
  simulateMockCheckout,
  toCheckoutError
} from './checkout';
import type { CartItem } from './stores/cart';
import type { KasirProduct } from './types';

const products: KasirProduct[] = [
  {
    id: 'p1',
    name: 'Kabel NYM',
    sku: 'KBL-1',
    unit: 'meter',
    allowDecimal: true,
    price: 13333,
    stockMilli: 10_000,
    thumbUrl: null
  },
  {
    id: 'p2',
    name: 'Pensil',
    sku: 'PNS-1',
    unit: 'pcs',
    allowDecimal: false,
    price: 2500,
    stockMilli: 3_000,
    thumbUrl: null
  }
];

const cartItems: CartItem[] = [
  {
    productId: 'p1',
    name: 'Kabel NYM',
    unit: 'meter',
    allowDecimal: true,
    price: 13333,
    qtyMilli: 400,
    stockMilli: 10_000,
    thumbUrl: null
  },
  {
    productId: 'p2',
    name: 'Pensil',
    unit: 'pcs',
    allowDecimal: false,
    price: 2500,
    qtyMilli: 2_000,
    stockMilli: 3_000,
    thumbUrl: null
  }
];

describe('buildCheckoutItems', () => {
  it('mengubah item keranjang menjadi payload p_items RPC', () => {
    expect(buildCheckoutItems(cartItems)).toEqual([
      { product_id: 'p1', qty: 0.4 },
      { product_id: 'p2', qty: 2 }
    ]);
  });

  it('menolak keranjang kosong dengan EMPTY_CART', () => {
    expect(() => buildCheckoutItems([])).toThrowError(CheckoutApiError);
    try {
      buildCheckoutItems([]);
    } catch (err) {
      expect(err).toBeInstanceOf(CheckoutApiError);
      expect((err as CheckoutApiError).code).toBe('EMPTY_CART');
    }
  });
});

describe('mapCheckoutResponse', () => {
  it('memetakan respons tunai dari RPC checkout', () => {
    const receipt = mapCheckoutResponse(
      {
        transaction_id: 'trx-1',
        trx_no: 42,
        created_at: '2026-12-07T02:41:00.000Z',
        total: 10333,
        amount_received: 20000,
        change_amount: 9667
      },
      'cash'
    );
    expect(receipt).toEqual({
      transactionId: 'trx-1',
      trxNo: 42,
      createdAt: '2026-12-07T02:41:00.000Z',
      paymentMethod: 'cash',
      total: 10333,
      amountReceived: 20000,
      changeAmount: 9667
    });
  });

  it('memetakan respons non tunai dengan uang diterima null', () => {
    const receipt = mapCheckoutResponse(
      {
        transaction_id: 'trx-2',
        trx_no: 43,
        created_at: '2026-12-07T02:45:00.000Z',
        total: 5333,
        amount_received: null,
        change_amount: null
      },
      'non_cash'
    );
    expect(receipt.amountReceived).toBeNull();
    expect(receipt.changeAmount).toBeNull();
  });
});

describe('shouldRefreshProducts & toCheckoutError', () => {
  it('menandai error stok/produk tidak aktif agar daftar dimuat ulang', () => {
    expect(
      shouldRefreshProducts(new CheckoutApiError('Stok tidak cukup', 'INSUFFICIENT_STOCK'))
    ).toBe(true);
    expect(
      shouldRefreshProducts(new CheckoutApiError('Barang tidak tersedia', 'PRODUCT_INACTIVE'))
    ).toBe(true);
    expect(shouldRefreshProducts(new CheckoutApiError('Uang kurang', 'AMOUNT_TOO_LOW'))).toBe(
      false
    );
  });

  it('memetakan kode error Supabase ke pesan Indonesia dan menyimpan kodenya', () => {
    const err = toCheckoutError({ message: 'INSUFFICIENT_STOCK' });
    expect(err.code).toBe('INSUFFICIENT_STOCK');
    expect(err.message).toBe('Stok tidak cukup');
  });
});

describe('simulateMockCheckout', () => {
  it('menghitung total, kembalian, dan mengurangi stok pada mode mock', () => {
    const sim = simulateMockCheckout(
      products,
      { items: cartItems, paymentMethod: 'cash', amountReceived: 15000 },
      101,
      '2026-12-07T03:00:00.000Z'
    );

    expect(sim.receipt.total).toBe(10333);
    expect(sim.receipt.changeAmount).toBe(4667);
    expect(sim.updatedProducts.find((p) => p.id === 'p1')?.stockMilli).toBe(9600);
    expect(sim.updatedProducts.find((p) => p.id === 'p2')?.stockMilli).toBe(1000);
    expect(sim.transaction.items).toHaveLength(2);
  });

  it('menolak stok kurang tanpa mengubah data', () => {
    expect(() =>
      simulateMockCheckout(
        products,
        {
          items: [{ ...cartItems[1]!, qtyMilli: 5000 }],
          paymentMethod: 'non_cash',
          amountReceived: null
        },
        102
      )
    ).toThrowError('Stok tidak cukup');
  });
});
