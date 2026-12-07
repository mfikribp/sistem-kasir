/**
 * Utilitas tanggal. "Hari" mengikuti WIB (Asia/Jakarta, UTC+7, tanpa DST) sesuai BR-08.
 * Dihitung manual dari offset tetap, jadi hasilnya sama di semua HP dan di Node (tidak
 * bergantung pada data zona waktu/ICU perangkat).
 */

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toDate(input: string | Date): Date {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`Waktu tidak valid: ${String(input)}`);
  }
  return date;
}

/** Tanggal WIB berformat "YYYY-MM-DD" untuk satu momen waktu. */
export function toJakartaIsoDate(input: string | Date = new Date()): string {
  const shifted = new Date(toDate(input).getTime() + WIB_OFFSET_MS);
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
}

/** Tanggal hari ini di WIB, "YYYY-MM-DD" (default laporan harian). */
export function todayJakarta(now: Date = new Date()): string {
  return toJakartaIsoDate(now);
}

/** Jam WIB "HH:mm" untuk satu momen waktu (mis. created_at dari database). */
export function formatTimeWib(input: string | Date): string {
  const shifted = new Date(toDate(input).getTime() + WIB_OFFSET_MS);
  return `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`;
}

/** Cek string "YYYY-MM-DD" adalah tanggal kalender yang sah. */
export function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** "2026-12-07" -> "7 Desember 2026". */
export function formatDateId(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) {
    throw new RangeError(`Tanggal tidak valid: ${isoDate}`);
  }
  const [year, month, day] = isoDate.split('-').map(Number);
  return `${day} ${MONTHS_ID[(month ?? 1) - 1] ?? ''} ${year}`;
}

/** Momen waktu -> "7 Desember 2026, 09:41" (WIB). */
export function formatDateTimeId(input: string | Date): string {
  return `${formatDateId(toJakartaIsoDate(input))}, ${formatTimeWib(input)}`;
}

/** Geser tanggal "YYYY-MM-DD" sebanyak n hari (boleh negatif). */
export function addDays(isoDate: string, days: number): string {
  if (!isValidIsoDate(isoDate)) {
    throw new RangeError(`Tanggal tidak valid: ${isoDate}`);
  }
  if (!Number.isInteger(days)) {
    throw new RangeError(`Jumlah hari harus bilangan bulat: ${days}`);
  }
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, (day ?? 1) + days));
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}
