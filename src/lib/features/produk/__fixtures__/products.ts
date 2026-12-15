import { toMilli } from '$shared/utils/qty';
import type { ProductUnit, ProdukItem } from '../types';

type Seed = [
  name: string,
  sku: string,
  unit: ProductUnit,
  price: number,
  stock: number,
  active: boolean
];

// Barang buatan program untuk uji tampilan: campuran pcs/meter, stok 0, dan barang arsip.
const HAND_SEEDS: Seed[] = [
  ['Kabel NYM 2x1,5', 'KBL-015', 'meter', 13333, 12.5, true],
  ['Kain Katun Putih', 'KAN-001', 'meter', 18500, 0.4, true],
  ['Selang Air Biru', 'SLG-001', 'meter', 9000, 0, true],
  ['Tali Rafia Merah', 'TLI-001', 'meter', 1500, 250.75, true],
  ['Lampu LED 9 Watt', 'LED-009', 'pcs', 18500, 54, true],
  ['Saklar Tunggal', 'SKL-001', 'pcs', 15000, 0, true],
  [
    'Nama Barang Contoh yang Sangat Panjang Sekali untuk Menguji Pemotongan Teks',
    'PJG-001',
    'pcs',
    99000,
    7,
    true
  ],
  ['Lampu Neon Lama', 'NEO-001', 'pcs', 12000, 5, false],
  ['Kabel Serabut Lama', 'KBL-099', 'meter', 8000, 3.2, false]
];

const GENERATED: Seed[] = Array.from({ length: 36 }, (_, i) => {
  const n = i + 1;
  const label = String(n).padStart(2, '0');
  return [
    `Barang Contoh ${label}`,
    `CTH-${label}`,
    'pcs',
    1000 + n * 500,
    n % 7 === 0 ? 0 : n * 3,
    n % 9 !== 0
  ];
});

export const FIXTURE_PRODUK: ProdukItem[] = [...HAND_SEEDS, ...GENERATED].map(
  ([name, sku, unit, price, stock, active], index) => ({
    id: `fixture-${index + 1}`,
    name,
    sku,
    unit,
    allowDecimal: unit === 'meter',
    price,
    stockMilli: toMilli(stock),
    thumbPath: null,
    imagePath: null,
    thumbUrl: null,
    imageUrl: null,
    isActive: active
  })
);
