import { describe, expect, it } from 'vitest';
import {
  buildImagePaths,
  collectOldImagePaths,
  computeScaledSize,
  formatKb,
  validateImageFile
} from './image';

describe('computeScaledSize', () => {
  it('mengecilkan sisi terpanjang sambil menjaga rasio aspek', () => {
    expect(computeScaledSize(1600, 800, 800)).toEqual({ width: 800, height: 400 });
    expect(computeScaledSize(900, 1800, 200)).toEqual({ width: 100, height: 200 });
  });

  it('tidak memperbesar gambar yang sudah kecil', () => {
    expect(computeScaledSize(150, 120, 200)).toEqual({ width: 150, height: 120 });
  });
});

describe('buildImagePaths', () => {
  it('membentuk path berversi sesuai DATABASE.md bagian 6', () => {
    expect(buildImagePaths('prod-1', 1733550000, 'webp')).toEqual({
      thumbPath: 'prod-1/thumb-1733550000.webp',
      mediumPath: 'prod-1/medium-1733550000.webp'
    });
    expect(buildImagePaths('prod-1', 1733550000, 'jpg', 'webp')).toEqual({
      thumbPath: 'prod-1/thumb-1733550000.jpg',
      mediumPath: 'prod-1/medium-1733550000.webp'
    });
  });
});

describe('collectOldImagePaths', () => {
  it('mengembalikan path lama yang berbeda dan menghapus duplikat', () => {
    expect(
      collectOldImagePaths(
        { thumbPath: 'p/thumb-1.webp', imagePath: 'p/medium-1.webp' },
        { thumbPath: 'p/thumb-2.webp', imagePath: 'p/medium-2.webp' }
      )
    ).toEqual(['p/thumb-1.webp', 'p/medium-1.webp']);

    expect(collectOldImagePaths({ thumbPath: 'p/same.webp', imagePath: 'p/same.webp' })).toEqual([
      'p/same.webp'
    ]);
  });
});

describe('validateImageFile & formatKb', () => {
  it('menolak file non-gambar, kosong, atau terlalu besar', () => {
    expect(validateImageFile({ type: 'text/csv', size: 100 })).toEqual({
      ok: false,
      error: 'File harus berupa gambar (JPG, PNG, atau WebP).'
    });
    expect(validateImageFile({ type: 'image/jpeg', size: 0 })).toEqual({
      ok: false,
      error: 'File gambar kosong.'
    });
    expect(validateImageFile({ type: 'image/jpeg', size: 20 * 1024 * 1024 })).toEqual({
      ok: false,
      error: 'Ukuran foto maksimal 15 MB.'
    });
    expect(validateImageFile({ type: 'image/webp', size: 12000 })).toEqual({ ok: true });
  });

  it('memformat ukuran dalam KB', () => {
    expect(formatKb(15360)).toBe('15 KB');
    expect(formatKb(400)).toBe('1 KB');
  });
});
