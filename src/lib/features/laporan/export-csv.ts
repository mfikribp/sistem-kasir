/**
 * Ekspor CSV laporan harian dan berbagi file (T-402, DATABASE.md bagian 4.5, SECURITY.md).
 */
import { fromMilli } from '$shared/utils/qty';
import type { DailyReport } from './types';

export const REPORT_CSV_HEADERS = [
  'Tanggal',
  'Jam',
  'No Transaksi',
  'Kasir',
  'Metode Bayar',
  'Status',
  'Nama Barang',
  'Satuan',
  'Jumlah',
  'Harga Satuan',
  'Subtotal',
  'Total Transaksi',
  'Uang Diterima',
  'Kembalian',
  'Alasan Void'
] as const;

export function reportCsvFilename(date: string): string {
  return `laporan-${date}.csv`;
}

/**
 * Amankan sel teks yang berawalan `=`, `+`, `-`, `@` agar tidak dijalankan sebagai rumus
 * di Excel (SECURITY.md), lalu bungkus kutip sesuai RFC 4180 bila perlu.
 */
export function sanitizeAndEscapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  let text = value;
  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Bangun isi berkas CSV UTF-8 dengan BOM (satu baris per item transaksi). */
export function buildReportCsv(report: DailyReport): string {
  const lines: string[] = [REPORT_CSV_HEADERS.map(sanitizeAndEscapeCsvCell).join(',')];

  for (const trx of report.transactions) {
    const methodLabel = trx.paymentMethod === 'cash' ? 'Tunai' : 'Non tunai';
    const statusLabel = trx.status === 'voided' ? 'Dibatalkan' : 'Selesai';
    const amountReceived = trx.amountReceived === null ? '' : trx.amountReceived;
    const changeAmount = trx.changeAmount === null ? '' : trx.changeAmount;
    const voidReason = trx.voidReason ?? '';

    if (trx.items.length === 0) {
      lines.push(
        [
          report.date,
          trx.time,
          trx.trxNo,
          trx.cashierName,
          methodLabel,
          statusLabel,
          '',
          '',
          '',
          '',
          '',
          trx.total,
          amountReceived,
          changeAmount,
          voidReason
        ]
          .map(sanitizeAndEscapeCsvCell)
          .join(',')
      );
      continue;
    }

    for (const item of trx.items) {
      lines.push(
        [
          report.date,
          trx.time,
          trx.trxNo,
          trx.cashierName,
          methodLabel,
          statusLabel,
          item.productName,
          item.unit,
          String(fromMilli(item.qtyMilli)),
          item.unitPrice,
          item.subtotal,
          trx.total,
          amountReceived,
          changeAmount,
          voidReason
        ]
          .map(sanitizeAndEscapeCsvCell)
          .join(',')
      );
    }
  }

  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

export type ExportCsvOutcome = 'shared' | 'downloaded' | 'cancelled';

function triggerDownload(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Bagikan CSV lewat Capacitor Share (APK), Web Share API (HP), atau unduh langsung (desktop). */
export async function shareOrDownloadReportCsv(report: DailyReport): Promise<ExportCsvOutcome> {
  const filename = reportCsvFilename(report.date);
  const csv = buildReportCsv(report);

  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
        import('@capacitor/filesystem'),
        import('@capacitor/share')
      ]);
      await Filesystem.writeFile({
        path: filename,
        data: csv,
        directory: Directory.Cache,
        encoding: Encoding.UTF8
      });
      const { uri } = await Filesystem.getUri({
        path: filename,
        directory: Directory.Cache
      });
      await Share.share({
        title: filename,
        text: `Laporan harian ${report.date}`,
        url: uri,
        dialogTitle: 'Bagikan laporan CSV'
      });
      return 'shared';
    }
  } catch (err) {
    if (err instanceof Error && /cancel/i.test(err.message)) {
      return 'cancelled';
    }
    // Lanjut ke Web Share API / unduh bila plugin gagal di lingkungan non-native.
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([csv], filename, { type: 'text/csv;charset=utf-8' });
    const canShareFiles =
      typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
    if (canShareFiles) {
      try {
        await navigator.share({
          files: [file],
          title: filename,
          text: `Laporan harian ${report.date}`
        });
        return 'shared';
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return 'cancelled';
        }
        // Browser menolak share file -> jatuh ke unduh berkas.
      }
    }
  }

  triggerDownload(csv, filename);
  return 'downloaded';
}
