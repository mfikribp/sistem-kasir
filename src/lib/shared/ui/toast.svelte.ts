import { SvelteMap } from 'svelte/reactivity';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

const DURATION_MS = 3000;
const MAX_VISIBLE = 3;

let nextId = 1;
const timers = new SvelteMap<number, ReturnType<typeof setTimeout>>();

/** State bersama. Hanya ToastHost yang membaca; ubah lewat showToast/dismissToast. */
export const toastState = $state<{ items: ToastItem[] }>({ items: [] });

export function dismissToast(id: number): void {
  const timer = timers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    timers.delete(id);
  }
  toastState.items = toastState.items.filter((item) => item.id !== id);
}

/** Tampilkan pemberitahuan singkat. Hilang sendiri setelah ±3 detik. */
export function showToast(message: string, kind: ToastKind = 'info'): number {
  const id = nextId;
  nextId += 1;
  toastState.items = [...toastState.items, { id, message, kind }];
  timers.set(
    id,
    setTimeout(() => dismissToast(id), DURATION_MS)
  );

  // Batasi 3 toast sekaligus; yang paling lama dibuang lebih dulu.
  while (toastState.items.length > MAX_VISIBLE) {
    const oldest = toastState.items[0];
    if (!oldest) break;
    dismissToast(oldest.id);
  }
  return id;
}
