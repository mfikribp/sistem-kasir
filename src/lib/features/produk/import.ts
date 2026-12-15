/**
 * Parsing, validasi, dan batching impor CSV barang (T-307, DATABASE.md bagian 4.4).
 */
import Papa from 'papaparse';
import { ERROR_MESSAGES, getErrorMessage } from '$shared/utils/errors';
import { MAX_QTY_MILLI, parseQty, toMilli } from '$shared/utils/qty';
import { MAX_NAME_LENGTH } from './form';
import type { ProductUnit } from './types';

export const IMPORT_BATCH_SIZE = 500;
const MAX_PRICE = 999_999_999_999_999; // ^[0-9]{1,15}$ di RPC import_products

export interface ImportProductRowInput {
  sku: string | null;
  name: string;
  unit: ProductUnit;
  price: number;
  stock: number;
}

export interface ParsedImportRow {
  /** Nomor baris pada berkas CSV (header = baris 1, data mulai baris 2). */
  lineNumber: number;
  payload: ImportProductRowInput;
  /** Nilai stok mentah dalam per-seribu untuk pratinjau/mock. */
  stockMilli: number;
}

export interface ImportRowError {
  lineNumber: number;
  code: string;
  message: string;
}

export interface ParseImportCsvResult {
  validRows: ParsedImportRow[];
  errors: ImportRowError[];
  totalDataRows: number;
}

export const IMPORT_TEMPLATE_CSV =
  '\uFEFF' +
  [
    'nama,sku,satuan,harga,stok',
    '"Pensil 2B",PNS-001,pcs,2500,20',
    '"Kabel NYM 2x1,5",KBL-015,meter,13333,"12,5"'
  ].join('\r\n') +
  '\r\n';

const HEADER_ALIASES: Record<string, 'name' | 'sku' | 'unit' | 'price' | 'stock'> = {
  nama: 'name',
  name: 'name',
  'nama barang': 'name',
  sku: 'sku',
  kode: 'sku',
  satuan: 'unit',
  unit: 'unit',
  harga: 'price',
  price: 'price',
  stok: 'stock',
  stock: 'stock',
  'stok awal': 'stock'
};

function normalizeHeader(raw: string): string {
  const cleaned = raw
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase();
  return HEADER_ALIASES[cleaned] ?? cleaned;
}

function readCell(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
}

function errorText(code: string): string {
  if (Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, code)) {
    return ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES];
  }
  return code;
}

/** Parse CSV teks (koma atau titik koma) dan validasi seluruh baris sekaligus. */
export function parseAndValidateImportCsv(csvText: string): ParseImportCsvResult {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  if (cleanText.trim() === '') {
    return {
      validRows: [],
      errors: [{ lineNumber: 1, code: 'EMPTY_FILE', message: 'File CSV kosong.' }],
      totalDataRows: 0
    };
  }

  const parsed = Papa.parse<Record<string, unknown>>(cleanText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: normalizeHeader
  });

  const fields = parsed.meta.fields ?? [];
  const hasRequiredHeaders =
    fields.includes('name') && fields.includes('unit') && fields.includes('price');

  if (!hasRequiredHeaders) {
    return {
      validRows: [],
      errors: [
        {
          lineNumber: 1,
          code: 'INVALID_HEADER',
          message: 'Header wajib memuat kolom: nama, satuan, harga (opsional: sku, stok).'
        }
      ],
      totalDataRows: 0
    };
  }

  const validRows: ParsedImportRow[] = [];
  const errors: ImportRowError[] = [];
  const seenSkus = new Set<string>();

  parsed.data.forEach((rawRow, index) => {
    const lineNumber = index + 2;
    const name = readCell(rawRow, 'name');
    const skuRaw = readCell(rawRow, 'sku');
    const sku = skuRaw === '' ? null : skuRaw;
    const unitRaw = readCell(rawRow, 'unit').toLowerCase();
    const priceRaw = readCell(rawRow, 'price');
    const stockRaw = readCell(rawRow, 'stock');

    let rowError: { code: string; message: string } | null = null;

    const nameLength = [...name].length;
    if (nameLength === 0 || nameLength > MAX_NAME_LENGTH) {
      rowError = {
        code: 'NAME_REQUIRED',
        message:
          nameLength === 0
            ? ERROR_MESSAGES.NAME_REQUIRED
            : `Nama maksimal ${MAX_NAME_LENGTH} karakter`
      };
    } else if (unitRaw !== 'pcs' && unitRaw !== 'meter') {
      rowError = { code: 'INVALID_UNIT', message: ERROR_MESSAGES.INVALID_UNIT };
    } else if (!/^\d{1,15}$/.test(priceRaw) || Number(priceRaw) > MAX_PRICE) {
      rowError = { code: 'INVALID_PRICE', message: ERROR_MESSAGES.INVALID_PRICE };
    } else {
      // Terima koma maupun titik sebagai pemisah desimal stok di CSV; validasi via parseQty.
      const stockForParse = stockRaw === '' ? '0' : stockRaw.replace('.', ',');
      let stockMilli = 0;
      if (stockForParse !== '0') {
        const parsedQty = parseQty(stockForParse, { allowDecimal: unitRaw === 'meter' });
        if (!parsedQty.ok) {
          rowError = {
            code: 'INVALID_STOCK',
            message:
              parsedQty.error === 'NOT_INTEGER'
                ? 'Stok awal satuan pcs harus bilangan bulat'
                : ERROR_MESSAGES.INVALID_STOCK
          };
        } else if (parsedQty.milli > MAX_QTY_MILLI) {
          rowError = { code: 'INVALID_STOCK', message: ERROR_MESSAGES.INVALID_STOCK };
        } else {
          stockMilli = parsedQty.milli;
        }
      }

      if (!rowError && sku !== null) {
        if (seenSkus.has(sku)) {
          rowError = {
            code: 'DUPLICATE_SKU_IN_FILE',
            message: ERROR_MESSAGES.DUPLICATE_SKU_IN_FILE
          };
        } else {
          seenSkus.add(sku);
        }
      }

      if (!rowError) {
        validRows.push({
          lineNumber,
          stockMilli,
          payload: {
            sku,
            name,
            unit: unitRaw,
            price: Number(priceRaw),
            stock: stockMilli / 1000
          }
        });
      }
    }

    if (rowError) {
      errors.push({ lineNumber, code: rowError.code, message: rowError.message });
    }
  });

  return {
    validRows,
    errors,
    totalDataRows: parsed.data.length
  };
}

/** Bagi baris valid menjadi batch ≤ 500 baris sesuai batas RPC `import_products`. */
export function chunkImportRows<T>(
  rows: readonly T[],
  batchSize: number = IMPORT_BATCH_SIZE
): T[][] {
  if (rows.length === 0) return [];
  const size = Math.max(1, Math.floor(batchSize));
  const batches: T[][] = [];
  for (let i = 0; i < rows.length; i += size) {
    batches.push(rows.slice(i, i + size));
  }
  return batches;
}

export interface RpcImportResponse {
  inserted: number;
  errors?: Array<{ row: number; code: string }>;
}

/** Petakan respons RPC `import_products` ke jumlah berhasil dan daftar error per nomor baris CSV. */
export function mapImportBatchResponse(
  raw: unknown,
  batch: readonly ParsedImportRow[]
): { inserted: number; errors: ImportRowError[] } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error(getErrorMessage(raw));
  }
  const obj = raw as RpcImportResponse;
  const inserted = typeof obj.inserted === 'number' ? obj.inserted : Number(obj.inserted ?? 0);
  const rawErrors = Array.isArray(obj.errors) ? obj.errors : [];

  const errors: ImportRowError[] = rawErrors.map((entry) => {
    const idx = Number(entry.row) - 1;
    const sourceRow = batch[idx];
    const lineNumber = sourceRow ? sourceRow.lineNumber : Number(entry.row);
    const code = typeof entry.code === 'string' ? entry.code : 'UNKNOWN';
    return {
      lineNumber,
      code,
      message: errorText(code)
    };
  });

  return { inserted, errors };
}

/** Validasi dan simulasi batch untuk mode mock (untuk `PUBLIC_USE_MOCK=true`). */
export function simulateMockImportBatch(
  existingSkus: ReadonlySet<string>,
  batch: readonly ParsedImportRow[]
): { inserted: number; errors: ImportRowError[] } {
  const errors: ImportRowError[] = [];
  const seen = new Set<string>();

  for (const row of batch) {
    const sku = row.payload.sku;
    if (sku !== null) {
      if (seen.has(sku)) {
        errors.push({
          lineNumber: row.lineNumber,
          code: 'DUPLICATE_SKU_IN_FILE',
          message: ERROR_MESSAGES.DUPLICATE_SKU_IN_FILE
        });
      } else if (existingSkus.has(sku)) {
        errors.push({
          lineNumber: row.lineNumber,
          code: 'SKU_EXISTS',
          message: ERROR_MESSAGES.SKU_EXISTS
        });
      }
      seen.add(sku);
    }
    const milli = toMilli(row.payload.stock);
    if (row.payload.unit === 'pcs' && milli % 1000 !== 0) {
      errors.push({
        lineNumber: row.lineNumber,
        code: 'INVALID_STOCK',
        message: ERROR_MESSAGES.INVALID_STOCK
      });
    }
  }

  if (errors.length > 0) return { inserted: 0, errors };
  return { inserted: batch.length, errors: [] };
}
