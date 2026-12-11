export type ProductUnit = 'pcs' | 'meter';

/** Satu barang di halaman kasir. Uang = rupiah bulat; stok = per-seribu (lihat qty.ts). */
export interface KasirProduct {
  id: string;
  name: string;
  sku: string | null;
  unit: ProductUnit;
  allowDecimal: boolean;
  price: number;
  stockMilli: number;
  thumbUrl: string | null;
}

/**
 * Baris mentah tabel `products` (hanya kolom yang dipilih).
 * Dibuat tangan karena database.types.ts belum ada (T-113).
 */
export interface ProductRow {
  id: string;
  name: string;
  sku: string | null;
  unit: string;
  allow_decimal: boolean;
  price: number | string;
  stock: number | string;
  thumb_path: string | null;
}

export interface ListProductsParams {
  search?: string;
  offset?: number;
  limit?: number;
}

export interface ProductPage {
  items: KasirProduct[];
  hasMore: boolean;
}

export type TransactionStatus = 'completed' | 'voided';
export type TransactionPaymentMethod = 'cash' | 'non_cash';

export interface TransactionItemRecord {
  id: string;
  productId: string;
  productName: string;
  unit: ProductUnit;
  qtyMilli: number;
  unitPrice: number;
  subtotal: number;
}

export interface TransactionRecord {
  id: string;
  trxNo: number;
  createdAt: string;
  cashierName: string;
  paymentMethod: TransactionPaymentMethod;
  total: number;
  amountReceived: number | null;
  changeAmount: number | null;
  status: TransactionStatus;
  voidedAt: string | null;
  voidedByName: string | null;
  voidReason: string | null;
  items: TransactionItemRecord[];
}
