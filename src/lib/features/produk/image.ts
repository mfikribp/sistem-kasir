/**
 * Kompresi dan penamaan gambar barang di sisi klien (T-303, DATABASE.md bagian 6).
 * Thumbnail: ±200 px (≤ 30 KB), sedang: ±800 px (≤ 150 KB), format WebP (atau JPEG fallback).
 */

export const THUMB_MAX_PX = 200;
export const THUMB_MAX_BYTES = 30 * 1024;
export const MEDIUM_MAX_PX = 800;
export const MEDIUM_MAX_BYTES = 150 * 1024;
export const MAX_INPUT_IMAGE_BYTES = 15 * 1024 * 1024;

export type ImageOutputMime = 'image/webp' | 'image/jpeg';

export interface ScaledDimensions {
  width: number;
  height: number;
}

export interface CompressedImageVariant {
  blob: Blob;
  mimeType: ImageOutputMime;
  ext: 'webp' | 'jpg';
  width: number;
  height: number;
}

export interface CompressedProductImages {
  thumb: CompressedImageVariant;
  medium: CompressedImageVariant;
}

export type ProdukImageAction =
  { type: 'none' } | { type: 'replace'; compressed: CompressedProductImages } | { type: 'remove' };

export function validateImageFile(file: {
  type: string;
  size: number;
}): { ok: true } | { ok: false; error: string } {
  if (file.type && !file.type.startsWith('image/')) {
    return { ok: false, error: 'File harus berupa gambar (JPG, PNG, atau WebP).' };
  }
  if (file.size <= 0) {
    return { ok: false, error: 'File gambar kosong.' };
  }
  if (file.size > MAX_INPUT_IMAGE_BYTES) {
    return { ok: false, error: 'Ukuran foto maksimal 15 MB.' };
  }
  return { ok: true };
}

/** Hitung ukuran baru agar sisi terpanjang ≤ `maxPx` tanpa memperbesar gambar kecil. */
export function computeScaledSize(width: number, height: number, maxPx: number): ScaledDimensions {
  if (width <= 0 || height <= 0 || maxPx <= 0) {
    return { width: 1, height: 1 };
  }
  const longest = Math.max(width, height);
  if (longest <= maxPx) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxPx / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  };
}

/** Pola path berversi di Storage (DATABASE.md bagian 6). */
export function buildImagePaths(
  productId: string,
  epoch: number,
  thumbExt: 'webp' | 'jpg',
  mediumExt: 'webp' | 'jpg' = thumbExt
): { thumbPath: string; mediumPath: string } {
  return {
    thumbPath: `${productId}/thumb-${epoch}.${thumbExt}`,
    mediumPath: `${productId}/medium-${epoch}.${mediumExt}`
  };
}

/** Kumpulkan path lama yang perlu dihapus dari Storage saat gambar diganti/dihapus. */
export function collectOldImagePaths(
  current: { thumbPath: string | null; imagePath: string | null },
  next: { thumbPath?: string | null; imagePath?: string | null } = {}
): string[] {
  const paths = new Set<string>();
  if (current.thumbPath && current.thumbPath !== next.thumbPath) {
    paths.add(current.thumbPath);
  }
  if (current.imagePath && current.imagePath !== next.imagePath) {
    paths.add(current.imagePath);
  }
  return [...paths];
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: ImageOutputMime,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function encodeWithinLimit(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxPx: number,
  maxBytes: number
): Promise<CompressedImageVariant> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');

  const qualities = [0.82, 0.72, 0.6, 0.48, 0.36];
  const scales = [1, 0.8];

  for (const extraScale of scales) {
    const dim = computeScaledSize(srcWidth, srcHeight, Math.round(maxPx * extraScale));
    canvas.width = dim.width;
    canvas.height = dim.height;
    ctx.clearRect(0, 0, dim.width, dim.height);
    // Isi latar putih untuk JPEG bila sumber PNG transparan; WebP tetap bersih.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, dim.width, dim.height);
    ctx.drawImage(source, 0, 0, dim.width, dim.height);

    for (const mimeType of ['image/webp', 'image/jpeg'] as const) {
      for (const quality of qualities) {
        const blob = await canvasToBlob(canvas, mimeType, quality);
        if (!blob) continue;
        // Pastikan browser benar-benar menghasilkan mime yang diminta (Safari lama fallback PNG).
        if (mimeType === 'image/webp' && blob.type !== 'image/webp') break;
        if (
          blob.size <= maxBytes ||
          (extraScale === scales[scales.length - 1] &&
            quality === qualities[qualities.length - 1] &&
            mimeType === 'image/jpeg')
        ) {
          return {
            blob,
            mimeType,
            ext: mimeType === 'image/webp' ? 'webp' : 'jpg',
            width: dim.width,
            height: dim.height
          };
        }
      }
    }
  }

  throw new Error('Gagal mengompres gambar sesuai batas ukuran.');
}

async function decodeImageSource(
  file: File
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      cleanup: () => bitmap.close()
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
      el.src = objectUrl;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(objectUrl)
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/** Kompres satu file gambar menjadi versi thumbnail (≤ 30 KB) dan sedang (≤ 150 KB). */
export async function compressProductImages(
  file: File,
  onProgress?: (percent: number, label: string) => void
): Promise<CompressedProductImages> {
  const checked = validateImageFile(file);
  if (!checked.ok) throw new Error(checked.error);

  onProgress?.(15, 'Membaca gambar...');
  const decoded = await decodeImageSource(file);
  try {
    onProgress?.(45, 'Membuat ukuran sedang...');
    const medium = await encodeWithinLimit(
      decoded.source,
      decoded.width,
      decoded.height,
      MEDIUM_MAX_PX,
      MEDIUM_MAX_BYTES
    );

    onProgress?.(80, 'Membuat thumbnail...');
    const thumb = await encodeWithinLimit(
      decoded.source,
      decoded.width,
      decoded.height,
      THUMB_MAX_PX,
      THUMB_MAX_BYTES
    );

    onProgress?.(100, 'Gambar siap');
    return { thumb, medium };
  } finally {
    decoded.cleanup();
  }
}

/** Format ukuran byte ke KB ringkas untuk pratinjau. */
export function formatKb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
