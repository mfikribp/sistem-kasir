import { describe, expect, it } from 'vitest';
import {
  REPORT_CSV_HEADERS,
  buildReportCsv,
  reportCsvFilename,
  sanitizeAndEscapeCsvCell
} from './export-csv';
import type { DailyReport } from './types';

describe('reportCsvFilename', () => {
  it('membentuk nama berkas sesuai DATABASE.md bagian 4.5', () => {
    expect(reportCsvFilename('2026-12-07')).toBe('laporan-2026-12-07.csv');
  });
});

describe('sanitizeAndEscapeCsvCell', () => {
  it('mengamankan sel berawalan =, +, -, @ terhadap CSV injection', () => {
    expect(sanitizeAndEscapeCsvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(sanitizeAndEscapeCsvCell('+123')).toBe("'+123");
    expect(sanitizeAndEscapeCsvCell('-hapus')).toBe("'-hapus");
    expect(sanitizeAndEscapeCsvCell('@admin')).toBe("'@admin");
    expect(sanitizeAndEscapeCsvCell('=1,2')).toBe(`"'=1,2"`);
  });

  it('membungkus koma dan tanda kutip ganda sesuai RFC 4180', () => {
    expect(sanitizeAndEscapeCsvCell('Kabel "NYM", 2x1.5')).toBe('"Kabel ""NYM"", 2x1.5"');
    expect(sanitizeAndEscapeCsvCell(12500)).toBe('12500');
    expect(sanitizeAndEscapeCsvCell(null)).toBe('');
  });
});

describe('buildReportCsv', () => {
  it('menghasilkan UTF-8 BOM, 15 header resmi, dan satu baris per item tanpa pemisah ribuan', () => {
    const report: DailyReport = {
      date: '2026-12-07',
      summary: {
        transactionCount: 1,
        voidedCount: 1,
        total: 5333,
        cashTotal: 5333,
        nonCashTotal: 0
      },
      transactions: [
        {
          id: 't1',
          trxNo: 123,
          time: '09:41',
          cashierName: 'Andi',
          paymentMethod: 'cash',
          status: 'completed',
          total: 5333,
          amountReceived: 10000,
          changeAmount: 4667,
          voidReason: null,
          items: [
            {
              productName: 'Kabel NYM',
              unit: 'meter',
              qtyMilli: 400,
              unitPrice: 13333,
              subtotal: 5333
            }
          ]
        },
        {
          id: 't2',
          trxNo: 124,
          time: '10:15',
          cashierName: '=Evil',
          paymentMethod: 'non_cash',
          status: 'voided',
          total: 5000,
          amountReceived: null,
          changeAmount: null,
          voidReason: '-salah hitung',
          items: [
            {
              productName: 'Pensil',
              unit: 'pcs',
              qtyMilli: 2000,
              unitPrice: 2500,
              subtotal: 5000
            }
          ]
        }
      ],
      productRecap: []
    };

    const csv = buildReportCsv(report);
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const rows = csv.slice(1).trim().split('\r\n');
    expect(rows).toHaveLength(3);
    expect(rows[0]).toBe(REPORT_CSV_HEADERS.join(','));
    expect(rows[1]).toBe(
      '2026-12-07,09:41,123,Andi,Tunai,Selesai,Kabel NYM,meter,0.4,13333,5333,5333,10000,4667,'
    );
    expect(rows[2]).toBe(
      "2026-12-07,10:15,124,'=Evil,Non tunai,Dibatalkan,Pensil,pcs,2,2500,5000,5000,,,'-salah hitung"
    );
  });
});
