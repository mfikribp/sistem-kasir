/**
 * Logika murni checkout kasir (T-205). Tanpa $state, tanpa Supabase.
 * Hitungan resmi selalu dilakukan di RPC `checkout`; simulasi di sini hanya untuk mode mock.
 */
import { ERROR_MESSAGES, MSG_UNKNOWN, getErrorCode, getErrorMessage } from '$shared/utils/errors';
import { subtotalPreview, sumRupiah } from '$shared/utils/money';
import { fromMilli } from '$shared/utils/qty';
import type { PaymentMethod } from './payment';
import type { CartItem } from './stores/cart';
import type { KasirProduct, TransactionItemRecord, TransactionRecord } from './types';

export interface CheckoutItemInput {
  product_id: string;
  qty: number;
}

export interface CheckoutParams {
  items: readonly CartItem[];
  paymentMethod: PaymentMethod;
  amountReceived: number | null;
}

export interface CheckoutReceipt {
  transactionId: string;
  trxNo: number;
  createdAt: string;
  paymentMethod: PaymentMethod;
  total: number;
  amountReceived: number | null;
  changeAmount: number | null;
}

export class CheckoutApiError extends Error {
  readonly code: string | null;

  constructor(message: string, code: string | null = null) {
    super(message);
    this.name = 'CheckoutApiError';
    this.code = code;
  }
}

const REFRESH_ERROR_CODES = new Set([
  'INSUFFICIENT_STOCK',
  'PRODUCT_INACTIVE',
  'PRODUCT_NOT_FOUND'
]);

/** Susun payload `p_items` untuk RPC `checkout`. */
export function buildCheckoutItems(items: readonly CartItem[]): CheckoutItemInput[] {
  if (items.length === 0) {
    throw new CheckoutApiError(ERROR_MESSAGES.EMPTY_CART, 'EMPTY_CART');
  }
  return items.map((item) => ({
    product_id: item.productId,
    qty: fromMilli(item.qtyMilli)
  }));
}

function readNumber(obj: Record<string, unknown>, key: string): number {
  const value = obj[key];
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    throw new CheckoutApiError(MSG_UNKNOWN, null);
  }
  return parsed;
}

function readNullableNumber(obj: Record<string, unknown>, key: string): number | null {
  const value = obj[key];
  if (value === null || value === undefined) return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    throw new CheckoutApiError(MSG_UNKNOWN, null);
  }
  return parsed;
}

/** Ubah respons JSON dari RPC `checkout` menjadi bentuk struk ringkas di UI. */
export function mapCheckoutResponse(raw: unknown, paymentMethod: PaymentMethod): CheckoutReceipt {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new CheckoutApiError(MSG_UNKNOWN, null);
  }
  const obj = raw as Record<string, unknown>;
  const transactionId = typeof obj.transaction_id === 'string' ? obj.transaction_id : '';
  const createdAt = typeof obj.created_at === 'string' ? obj.created_at : '';
  if (!transactionId || !createdAt) {
    throw new CheckoutApiError(MSG_UNKNOWN, null);
  }

  return {
    transactionId,
    trxNo: readNumber(obj, 'trx_no'),
    createdAt,
    paymentMethod,
    total: readNumber(obj, 'total'),
    amountReceived: readNullableNumber(obj, 'amount_received'),
    changeAmount: readNullableNumber(obj, 'change_amount')
  };
}

/** Benar bila daftar barang perlu dimuat ulang agar stok terbaru tampil (mis. kalah balapan stok). */
export function shouldRefreshProducts(err: unknown): boolean {
  if (err instanceof CheckoutApiError && err.code !== null) {
    return REFRESH_ERROR_CODES.has(err.code);
  }
  const code = getErrorCode(err);
  return code !== null && REFRESH_ERROR_CODES.has(code);
}

/** Ubah error apa pun dari RPC `checkout` menjadi `CheckoutApiError` berbahasa Indonesia. */
export function toCheckoutError(err: unknown): CheckoutApiError {
  if (err instanceof CheckoutApiError) return err;
  const code = getErrorCode(err);
  const message = getErrorMessage(err, MSG_UNKNOWN);
  return new CheckoutApiError(message, code);
}

export interface MockCheckoutSimulation {
  receipt: CheckoutReceipt;
  updatedProducts: KasirProduct[];
  transaction: TransactionRecord;
}

/** Simulasi atomik RPC `checkout` untuk mode `PUBLIC_USE_MOCK=true`. */
export function simulateMockCheckout(
  products: readonly KasirProduct[],
  params: CheckoutParams,
  trxNo: number,
  nowIso: string = new Date().toISOString()
): MockCheckoutSimulation {
  if (params.items.length === 0) {
    throw new CheckoutApiError(ERROR_MESSAGES.EMPTY_CART, 'EMPTY_CART');
  }

  const neededByProduct = new Map<string, number>();
  for (const item of params.items) {
    if (!Number.isSafeInteger(item.qtyMilli) || item.qtyMilli <= 0) {
      throw new CheckoutApiError(ERROR_MESSAGES.INVALID_QTY, 'INVALID_QTY');
    }
    neededByProduct.set(item.productId, (neededByProduct.get(item.productId) ?? 0) + item.qtyMilli);
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  const subtotals: number[] = [];
  const trxItems: TransactionItemRecord[] = [];
  const nextStockById = new Map<string, number>();

  for (const [productId, qtyMilli] of neededByProduct.entries()) {
    const product = productMap.get(productId);
    if (!product) {
      throw new CheckoutApiError(ERROR_MESSAGES.PRODUCT_NOT_FOUND, 'PRODUCT_NOT_FOUND');
    }
    if (!product.allowDecimal && qtyMilli % 1000 !== 0) {
      throw new CheckoutApiError(ERROR_MESSAGES.QTY_NOT_INTEGER, 'QTY_NOT_INTEGER');
    }
    if (qtyMilli > product.stockMilli) {
      throw new CheckoutApiError(ERROR_MESSAGES.INSUFFICIENT_STOCK, 'INSUFFICIENT_STOCK');
    }
    const subtotal = subtotalPreview(product.price, qtyMilli);
    subtotals.push(subtotal);
    nextStockById.set(productId, product.stockMilli - qtyMilli);
    trxItems.push({
      id: `mock-item-${trxNo}-${trxItems.length + 1}`,
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      qtyMilli,
      unitPrice: product.price,
      subtotal
    });
  }

  const total = sumRupiah(subtotals);
  let amountReceived: number | null = null;
  let changeAmount: number | null = null;

  if (params.paymentMethod === 'cash') {
    if (params.amountReceived === null) {
      throw new CheckoutApiError(ERROR_MESSAGES.AMOUNT_REQUIRED, 'AMOUNT_REQUIRED');
    }
    if (params.amountReceived < total) {
      throw new CheckoutApiError(ERROR_MESSAGES.AMOUNT_TOO_LOW, 'AMOUNT_TOO_LOW');
    }
    amountReceived = params.amountReceived;
    changeAmount = params.amountReceived - total;
  } else if (params.paymentMethod === 'non_cash') {
    if (params.amountReceived !== null) {
      throw new CheckoutApiError(ERROR_MESSAGES.INVALID_PAYMENT, 'INVALID_PAYMENT');
    }
  } else {
    throw new CheckoutApiError(ERROR_MESSAGES.INVALID_PAYMENT_METHOD, 'INVALID_PAYMENT_METHOD');
  }

  const transactionId = `mock-trx-${trxNo}`;
  const updatedProducts = products.map((product) => {
    const nextStock = nextStockById.get(product.id);
    return nextStock === undefined ? product : { ...product, stockMilli: nextStock };
  });

  const receipt: CheckoutReceipt = {
    transactionId,
    trxNo,
    createdAt: nowIso,
    paymentMethod: params.paymentMethod,
    total,
    amountReceived,
    changeAmount
  };

  const transaction: TransactionRecord = {
    id: transactionId,
    trxNo,
    createdAt: nowIso,
    cashierName: 'Kasir Uji',
    paymentMethod: params.paymentMethod,
    total,
    amountReceived,
    changeAmount,
    status: 'completed',
    voidedAt: null,
    voidedByName: null,
    voidReason: null,
    items: trxItems
  };

  return { receipt, updatedProducts, transaction };
}
