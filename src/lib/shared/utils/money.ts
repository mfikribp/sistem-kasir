/**
 * Utilitas uang. Semua uang = bilangan bulat rupiah.
 * Hasil di sini hanya PRATINJAU; total resmi dihitung ulang di database (RPC `checkout`).
 */

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} harus bilangan bulat tidak negatif, diterima: ${value}`);
  }
}

/** Format rupiah: 12500 -> "Rp12.500", -500 -> "-Rp500". */
export function formatRupiah(amount: number | bigint): string {
  let value: bigint;
  if (typeof amount === 'bigint') {
    value = amount;
  } else {
    if (!Number.isSafeInteger(amount)) {
      throw new RangeError(`Nilai uang harus bilangan bulat, diterima: ${amount}`);
    }
    value = BigInt(amount);
  }
  const negative = value < 0n;
  const digits = (negative ? -value : value).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negative ? '-' : ''}Rp${grouped}`;
}

/**
 * Ubah teks rupiah menjadi bilangan bulat. Titik dianggap pemisah ribuan.
 * "12.500" -> 12500, "Rp 12.500" -> 12500, "12,5" -> null, "" -> null.
 */
export function parseRupiah(input: string): number | null {
  const cleaned = input.replace(/^\s*Rp\.?/i, '').replace(/[\s.]/g, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isSafeInteger(value) ? value : null;
}

/**
 * Subtotal pratinjau = floor((harga x qtyMilli + 500) / 1000).
 * `qtyMilli` = jumlah dalam per-seribu (0,4 -> 400), lihat qty.ts.
 * Setengah dibulatkan ke atas, sama dengan `round()` di database (BR-01).
 */
export function subtotalPreview(price: number, qtyMilli: number): number {
  assertNonNegativeInteger(price, 'Harga');
  assertNonNegativeInteger(qtyMilli, 'Jumlah (per-seribu)');
  return Number((BigInt(price) * BigInt(qtyMilli) + 500n) / 1000n);
}

/** Jumlahkan sejumlah nilai rupiah (total = jumlah semua subtotal). */
export function sumRupiah(values: readonly number[]): number {
  let total = 0;
  for (const value of values) {
    assertNonNegativeInteger(value, 'Subtotal');
    total += value;
  }
  if (!Number.isSafeInteger(total)) {
    throw new RangeError('Total terlalu besar');
  }
  return total;
}

/** Kembalian tunai = uang diterima - total. `null` bila uang kurang dari total (BR-04). */
export function changeFor(total: number, received: number): number | null {
  assertNonNegativeInteger(total, 'Total');
  assertNonNegativeInteger(received, 'Uang diterima');
  return received >= total ? received - total : null;
}
