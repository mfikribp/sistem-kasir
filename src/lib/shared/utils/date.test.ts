import { describe, expect, it } from 'vitest';
import {
  addDays,
  formatDateId,
  formatDateTimeId,
  formatTimeWib,
  isValidIsoDate,
  toJakartaIsoDate,
  todayJakarta
} from './date';

describe('toJakartaIsoDate', () => {
  it('23:30 WIB masih hari yang sama', () => {
    expect(toJakartaIsoDate('2026-12-07T16:30:00Z')).toBe('2026-12-07');
  });

  it('00:30 WIB sudah hari berikutnya', () => {
    expect(toJakartaIsoDate('2026-12-07T17:30:00Z')).toBe('2026-12-08');
  });

  it('batas tepat tengah malam WIB', () => {
    expect(toJakartaIsoDate('2026-12-07T16:59:59Z')).toBe('2026-12-07');
    expect(toJakartaIsoDate('2026-12-07T17:00:00Z')).toBe('2026-12-08');
  });

  it('todayJakarta memakai WIB', () => {
    expect(todayJakarta(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01-01');
  });
});

describe('formatTimeWib', () => {
  it('memformat jam WIB', () => {
    expect(formatTimeWib('2026-12-07T02:41:00Z')).toBe('09:41');
    expect(formatTimeWib('2026-12-07T17:05:00Z')).toBe('00:05');
  });
});

describe('formatDateId / formatDateTimeId', () => {
  it('memformat tanggal Indonesia', () => {
    expect(formatDateId('2026-12-07')).toBe('7 Desember 2026');
    expect(formatDateId('2027-01-01')).toBe('1 Januari 2027');
  });

  it('memformat tanggal dan jam', () => {
    expect(formatDateTimeId('2026-12-07T02:41:00Z')).toBe('7 Desember 2026, 09:41');
  });

  it('menolak tanggal tidak valid', () => {
    expect(() => formatDateId('2026-02-30')).toThrow();
  });
});

describe('isValidIsoDate', () => {
  it('memeriksa tanggal kalender', () => {
    expect(isValidIsoDate('2026-12-07')).toBe(true);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('7-12-2026')).toBe(false);
  });
});

describe('addDays', () => {
  it('menggeser tanggal lintas bulan dan tahun', () => {
    expect(addDays('2026-12-07', 1)).toBe('2026-12-08');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-07', 0)).toBe('2026-12-07');
  });
});
