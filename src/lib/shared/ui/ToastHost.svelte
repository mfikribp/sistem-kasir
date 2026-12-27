<script lang="ts">
  import { fly } from 'svelte/transition';
  import { motionDuration } from './motion';
  import { dismissToast, toastState, type ToastKind } from './toast.svelte';

  const kindClass: Record<ToastKind, string> = {
    success: 'glass-toast-dark text-white',
    error: 'glass-toast-danger text-white',
    info: 'glass-toast-dark text-white'
  };

  const iconTint: Record<ToastKind, string> = {
    success: 'bg-brand text-white',
    error: 'bg-white/20 text-white',
    info: 'bg-white/20 text-white'
  };

  // Ikon berbeda per jenis supaya maknanya tidak hanya bergantung pada warna.
  const kindIcon: Record<ToastKind, string> = {
    success: 'M5 13l4 4L19 7',
    error: 'M12 7v6M12 17h.01',
    info: 'M12 11v6M12 7h.01'
  };
</script>

<div
  aria-live="polite"
  class="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4"
>
  {#each toastState.items as toast (toast.id)}
    <div
      role={toast.kind === 'error' ? 'alert' : undefined}
      class="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl py-1.5 pr-1.5 pl-3 text-sm font-medium shadow-lg {kindClass[
        toast.kind
      ]}"
      transition:fly={{ y: 12, duration: motionDuration(160) }}
    >
      <span
        class="flex size-7 shrink-0 items-center justify-center rounded-full {iconTint[toast.kind]}"
        aria-hidden="true"
      >
        <svg
          class="size-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d={kindIcon[toast.kind]} />
        </svg>
      </span>
      <p class="min-w-0 flex-1 py-1.5">{toast.message}</p>
      <button
        type="button"
        class="flex size-10 shrink-0 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white"
        aria-label="Tutup pemberitahuan"
        onclick={() => dismissToast(toast.id)}
      >
        <svg
          class="size-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  {/each}
</div>
