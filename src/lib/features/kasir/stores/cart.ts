/**
 * Logika murni keranjang kasir (T-202). Tanpa $state, tanpa Supabase.
 * Subtotal dan total di sini hanya PRATINJAU; hasil resmi dihitung ulang di RPC `checkout`.
 * Semua fungsi tidak mengubah keranjang lama, selalu mengembalikan keranjang baru.
 */
import { subtotalPreview, sumRupiah } from '$shared/utils/money';
import type { QtyParseError } from '$shared/utils/qty';
import { exceedsStock, parseQty, qtyErrorMessage } from '$shared/utils/qty';
import type { KasirProduct, ProductUnit } from '../types';

/** Satu baris keranjang. Uang = rupiah bulat; jumlah dan stok = per-seribu (lihat qty.ts). */
export interface CartItem {
  productId: string;
  name: string;
  unit: ProductUnit;
  allowDecimal: boolean;
  price: number;
  qtyMilli: number;
  stockMilli: number;
  thumbUrl: string | null;
}

/** Urutan = urutan barang pertama kali ditambahkan. */
export type Cart = readonly CartItem[];

export type CartError = QtyParseError | 'OUT_OF_STOCK' | 'EXCEEDS_STOCK' | 'ITEM_NOT_FOUND';

export type CartResult = { ok: true; cart: Cart } | { ok: false; error: CartError };

function succeed(cart: Cart): CartResult {
  return { ok: true, cart };
}

function fail(error: CartError): CartResult {
  return { ok: false, error };
}

export function emptyCart(): Cart {
  return [];
}

/**
 * Tambah barang ke keranjang. `qtyText` = teks jumlah dengan koma ("2", "0,4").
 * Barang yang sama digabung (jumlah dijumlahkan); hasil gabungan juga dicek terhadap stok.
 * Data barang (harga, nama, stok) diambil dari `product` terbaru.
 */
export function addItem(cart: Cart, product: KasirProduct, qtyText: string): CartResult {
  if (product.stockMilli <= 0) return fail('OUT_OF_STOCK');

  const parsed = parseQty(qtyText, { allowDecimal: product.allowDecimal });
  if (!parsed.ok) return fail(parsed.error);

  const existing = cart.find((item) => item.productId === product.id);
  const qtyMilli = (existing?.qtyMilli ?? 0) + parsed.milli;
  if (exceedsStock(qtyMilli, product.stockMilli)) return fail('EXCEEDS_STOCK');

  const next: CartItem = {
    productId: product.id,
    name: product.name,
    unit: product.unit,
    allowDecimal: product.allowDecimal,
    price: product.price,
    qtyMilli,
    stockMilli: product.stockMilli,
    thumbUrl: product.thumbUrl
  };

  if (!existing) return succeed([...cart, next]);
  return succeed(cart.map((item) => (item.productId === product.id ? next : item)));
}

/** Ganti jumlah sebuah barang (bukan menambah). Memakai snapshot stok di item. */
export function setQty(cart: Cart, productId: string, qtyText: string): CartResult {
  const existing = cart.find((item) => item.productId === productId);
  if (!existing) return fail('ITEM_NOT_FOUND');

  const parsed = parseQty(qtyText, { allowDecimal: existing.allowDecimal });
  if (!parsed.ok) return fail(parsed.error);
  if (exceedsStock(parsed.milli, existing.stockMilli)) return fail('EXCEEDS_STOCK');

  return succeed(
    cart.map((item) => (item.productId === productId ? { ...item, qtyMilli: parsed.milli } : item))
  );
}

/** Hapus barang. Id yang tidak ada tidak menimbulkan error (keranjang tetap sama isinya). */
export function removeItem(cart: Cart, productId: string): Cart {
  return cart.filter((item) => item.productId !== productId);
}

/** Subtotal pratinjau satu baris (BR-01: setengah dibulatkan ke atas). */
export function itemSubtotal(item: CartItem): number {
  return subtotalPreview(item.price, item.qtyMilli);
}

/** Total pratinjau = jumlah semua subtotal. Keranjang kosong = 0. */
export function cartTotal(cart: Cart): number {
  return sumRupiah(cart.map(itemSubtotal));
}

export function cartErrorMessage(error: CartError): string {
  switch (error) {
    case 'OUT_OF_STOCK':
      return 'Stok habis';
    case 'EXCEEDS_STOCK':
      return 'Jumlah melebihi stok';
    case 'ITEM_NOT_FOUND':
      return 'Barang tidak ada di keranjang';
    default:
      return qtyErrorMessage(error);
  }
}
