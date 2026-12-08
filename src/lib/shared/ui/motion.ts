/** Durasi animasi: 0 bila pengguna memilih mengurangi gerak (prefers-reduced-motion). */
export function motionDuration(ms: number): number {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return ms;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
}
