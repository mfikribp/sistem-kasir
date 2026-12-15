export type ProductUnit = 'pcs' | 'meter';

/** Filter daftar kelola: barang aktif atau barang yang diarsipkan. */
export type ProductStatus = 'active' | 'archived';

/** Satu barang di halaman kelola. Uang = rupiah bulat; stok = per-seribu (lihat qty.ts). */
export interface ProdukItem {
  id: string;
  name: string;
  sku: string | null;
  unit: ProductUnit;
  allowDecimal: boolean;
  price: number;
  stockMilli: number;
  thumbPath: string | null;
  imagePath: string | null;
  thumbUrl: string | null;
  imageUrl: string | null;
  isActive: boolean;
}

/** Baris mentah tabel `products` (hanya kolom yang dipilih). */
export interface ProdukRow {
  id: string;
  name: string;
  sku: string | null;
  unit: string;
  allow_decimal: boolean;
  price: number | string;
  stock: number | string;
  thumb_path: string | null;
  image_path: string | null;
  is_active: boolean;
}

export interface ListProdukParams {
  search?: string;
  status?: ProductStatus;
  offset?: number;
  limit?: number;
}

export interface ProdukPage {
  items: ProdukItem[];
  hasMore: boolean;
}

/** Isian form barang: semua berupa teks mentah dari input. Harga memakai titik ribuan ("12.500"). */
export interface ProdukFormValues {
  name: string;
  sku: string;
  unit: ProductUnit;
  price: string;
}

/** Kolom yang boleh dikirim klien saat tambah atau ubah barang (DATABASE.md bagian 3). Tanpa stock. */
export interface ProdukPayload {
  name: string;
  sku: string | null;
  unit: ProductUnit;
  allow_decimal: boolean;
  price: number;
}

export type StockDirection = 'add' | 'subtract';

/** Alasan perubahan stok yang diizinkan oleh RPC `adjust_stock` (DATABASE.md bagian 4.3). */
export type StockAdjustReason = 'restock' | 'correction' | 'damaged_lost' | 'initial_import';

export interface AdjustStockParams {
  productId: string;
  deltaMilli: number;
  reason: StockAdjustReason;
  note?: string;
}
