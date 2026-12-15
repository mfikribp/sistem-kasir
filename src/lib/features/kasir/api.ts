import { env } from '$env/dynamic/public';
import { supabase } from '$lib/supabase/client';
import type { Json } from '$lib/supabase/database.types';
import { ERROR_MESSAGES, getErrorMessage } from '$shared/utils/errors';
import {
  buildCheckoutItems,
  mapCheckoutResponse,
  simulateMockCheckout,
  toCheckoutError,
  type CheckoutParams,
  type CheckoutReceipt
} from './checkout';
import type { TransactionRow } from './history';
import { mapTransactionRow, todayWibRange, validateVoidReason } from './history';
import { buildSearchFilter, mapProductRow } from './search';
import type {
  KasirProduct,
  ListProductsParams,
  ProductPage,
  ProductRow,
  TransactionRecord
} from './types';

export const DEFAULT_PAGE_SIZE = 30;
const MAX_PAGE_SIZE = 100;
const MOCK_DELAY_MS = 200;
const PRODUCT_COLUMNS = 'id, name, sku, unit, allow_decimal, price, stock, thumb_path';
const TRANSACTION_COLUMNS = `
  id, trx_no, created_at, payment_method, total, amount_received, change_amount,
  status, voided_at, void_reason,
  cashier:profiles!transactions_cashier_id_fkey(display_name),
  voider:profiles!transactions_voided_by_fkey(display_name),
  transaction_items(id, product_id, product_name, unit, qty, unit_price, subtotal)
`;

let mockProductsCache: KasirProduct[] | null = null;
let mockTransactionsCache: TransactionRecord[] | null = null;
let nextMockTrxNo = 1000;

/** Dibaca saat dipanggil, bukan saat modul dimuat. Tanpa variabel = data asli. */
function isMockMode(): boolean {
  return env.PUBLIC_USE_MOCK === 'true';
}

function thumbUrlFor(path: string): string {
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

async function getMockProducts(): Promise<KasirProduct[]> {
  if (!mockProductsCache) {
    // Dimuat dinamis supaya fixture tidak ikut bundle awal saat mock mati.
    const { FIXTURE_PRODUCTS } = await import('./__fixtures__/products');
    mockProductsCache = FIXTURE_PRODUCTS.map((p) => ({ ...p }));
  }
  return mockProductsCache;
}

async function listMock(search: string, offset: number, limit: number): Promise<ProductPage> {
  const products = await getMockProducts();
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));

  const term = search.trim().toLowerCase();
  const matched = products
    .filter(
      (p) =>
        term === '' ||
        p.name.toLowerCase().includes(term) ||
        (p.sku ?? '').toLowerCase().includes(term)
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'id') || a.id.localeCompare(b.id));

  return {
    items: matched.slice(offset, offset + limit),
    hasMore: offset + limit < matched.length
  };
}

async function listRemote(search: string, offset: number, limit: number): Promise<ProductPage> {
  // Filter harus dipasang sebelum order/range (urutan tipe di supabase-js).
  let query = supabase.from('products').select(PRODUCT_COLUMNS).eq('is_active', true);

  const filter = buildSearchFilter(search);
  if (filter !== null) query = query.or(filter);

  // Minta limit + 1 baris untuk tahu masih ada halaman berikutnya, tanpa query hitung.
  const { data, error } = await query
    .order('name')
    .order('id')
    .range(offset, offset + limit);
  if (error) throw new Error(getErrorMessage(error));

  const rows = (data ?? []) as ProductRow[];
  return {
    items: rows.slice(0, limit).map((row) => mapProductRow(row, thumbUrlFor)),
    hasMore: rows.length > limit
  };
}

/** Daftar barang aktif untuk halaman kasir. Satu-satunya pintu ke data barang di fitur ini. */
export async function listProducts(params: ListProductsParams = {}): Promise<ProductPage> {
  const search = params.search ?? '';
  const offset = Math.max(0, Math.floor(params.offset ?? 0));
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(params.limit ?? DEFAULT_PAGE_SIZE)));
  return isMockMode() ? listMock(search, offset, limit) : listRemote(search, offset, limit);
}

async function getMockTransactions(): Promise<TransactionRecord[]> {
  if (!mockTransactionsCache) {
    const { FIXTURE_TRANSACTIONS } = await import('./__fixtures__/transactions');
    mockTransactionsCache = FIXTURE_TRANSACTIONS.map((trx) => ({
      ...trx,
      items: trx.items.map((item) => ({ ...item }))
    }));
    const maxNo = mockTransactionsCache.reduce((max, trx) => Math.max(max, trx.trxNo), 0);
    if (maxNo >= nextMockTrxNo) nextMockTrxNo = maxNo + 1;
  }
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
  return mockTransactionsCache.map((trx) => ({
    ...trx,
    items: trx.items.map((item) => ({ ...item }))
  }));
}

/** Simpan transaksi dan kurangi stok secara atomik lewat RPC `checkout` (BR-01..BR-05). */
export async function checkout(params: CheckoutParams): Promise<CheckoutReceipt> {
  const rpcItems = buildCheckoutItems(params.items);

  if (isMockMode()) {
    const products = await getMockProducts();
    await getMockTransactions();
    await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
    const sim = simulateMockCheckout(products, params, nextMockTrxNo++);
    mockProductsCache = sim.updatedProducts;
    mockTransactionsCache = [sim.transaction, ...(mockTransactionsCache ?? [])];
    return sim.receipt;
  }

  const { data, error } = await supabase.rpc('checkout', {
    p_items: rpcItems as unknown as Json,
    p_payment_method: params.paymentMethod,
    ...(params.paymentMethod === 'cash' && params.amountReceived !== null
      ? { p_amount_received: params.amountReceived }
      : {})
  });
  if (error) throw toCheckoutError(error);
  return mapCheckoutResponse(data, params.paymentMethod);
}

/** Daftar transaksi hari ini (WIB), urut terbaru di atas. */
export async function listTodayTransactions(): Promise<TransactionRecord[]> {
  if (isMockMode()) return getMockTransactions();

  const { startIso, endIso } = todayWibRange();
  const { data, error } = await supabase
    .from('transactions')
    .select(TRANSACTION_COLUMNS)
    .gte('created_at', startIso)
    .lt('created_at', endIso)
    .order('created_at', { ascending: false })
    .order('trx_no', { ascending: false });

  if (error) throw new Error(getErrorMessage(error));
  const rows = (data ?? []) as unknown as TransactionRow[];
  return rows.map(mapTransactionRow);
}

/** Batalkan transaksi dan kembalikan stok lewat RPC `void_transaction` (BR-07). */
export async function voidTransaction(transactionId: string, rawReason: string): Promise<void> {
  const checked = validateVoidReason(rawReason);
  if (!checked.ok) throw new Error(checked.error);

  if (isMockMode()) {
    const list = await getMockTransactions();
    const index = list.findIndex((trx) => trx.id === transactionId);
    if (index === -1) throw new Error(ERROR_MESSAGES.TRANSACTION_NOT_FOUND);
    const target = list[index];
    if (!target || target.status === 'voided') throw new Error(ERROR_MESSAGES.ALREADY_VOIDED);
    if (mockTransactionsCache) {
      mockTransactionsCache[index] = {
        ...target,
        status: 'voided',
        voidedAt: new Date().toISOString(),
        voidedByName: 'Kasir Uji',
        voidReason: checked.reason
      };
      if (mockProductsCache) {
        const returned = new Map<string, number>();
        for (const item of target.items) {
          returned.set(item.productId, (returned.get(item.productId) ?? 0) + item.qtyMilli);
        }
        mockProductsCache = mockProductsCache.map((product) => {
          const delta = returned.get(product.id);
          return delta ? { ...product, stockMilli: product.stockMilli + delta } : product;
        });
      }
    }
    return;
  }

  const { error } = await supabase.rpc('void_transaction', {
    p_transaction_id: transactionId,
    p_reason: checked.reason
  });
  if (error) throw new Error(getErrorMessage(error));
}
