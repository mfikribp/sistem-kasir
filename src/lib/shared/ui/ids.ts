let counter = 0;

/** Id unik untuk menghubungkan label, pesan error, dan judul dialog (aria). */
export function createId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}
