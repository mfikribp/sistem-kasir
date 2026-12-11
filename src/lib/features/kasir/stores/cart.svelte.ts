/**
 * Pembungkus reaktif keranjang kasir (T-203). Satu instance bersama, jadi isi keranjang
 * tetap ada saat pindah tab. Aturan dan hitungan ada di cart.ts (logika murni).
 * Total di sini hanya PRATINJAU; hasil resmi dihitung ulang di RPC `checkout`.
 */
import type { KasirProduct } from '../types';
import type { Cart, CartError, CartResult } from './cart';
import { addItem, cartTotal, emptyCart, removeItem, setQty } from './cart';

class CartStore {
  items = $state.raw<Cart>(emptyCart());
  /** Jumlah baris (jenis barang), bukan jumlah satuan. */
  count = $derived(this.items.length);
  total = $derived(cartTotal(this.items));

  /** Tambah barang. Mengembalikan kode error, atau null bila berhasil. */
  add(product: KasirProduct, qtyText: string): CartError | null {
    return this.apply(addItem(this.items, product, qtyText));
  }

  /** Ganti jumlah. Bila gagal, keranjang tidak berubah. */
  setQty(productId: string, qtyText: string): CartError | null {
    return this.apply(setQty(this.items, productId, qtyText));
  }

  remove(productId: string): void {
    this.items = removeItem(this.items, productId);
  }

  clear(): void {
    this.items = emptyCart();
  }

  private apply(result: CartResult): CartError | null {
    if (!result.ok) return result.error;
    this.items = result.cart;
    return null;
  }
}

export const cart = new CartStore();
