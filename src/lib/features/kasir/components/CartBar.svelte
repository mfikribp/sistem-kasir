<script lang="ts">
  import { formatRupiah } from '$shared/utils/money';

  interface Props {
    count: number;
    total: number;
    onopen: () => void;
  }

  let { count, total, onopen }: Props = $props();
</script>

{#if count > 0}
  <div
    class="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 px-3.5"
  >
    <button
      type="button"
      onclick={onopen}
      class="bg-brand hover:bg-brand-hover pointer-events-auto mx-auto flex min-h-14 w-full max-w-xl items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left text-white shadow-[var(--shadow-float)] transition-[transform,background-color] active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100"
    >
      <div class="flex min-w-0 items-center gap-3">
        <span
          class="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 px-2 text-sm font-bold tabular-nums"
        >
          {count}
        </span>
        <div class="min-w-0 leading-tight">
          <p class="text-xs font-medium text-white/80">Total keranjang</p>
          <p class="truncate text-lg font-bold tabular-nums">{formatRupiah(total)}</p>
        </div>
      </div>
      <span class="inline-flex shrink-0 items-center gap-1 text-sm font-semibold">
        Lihat
        <svg
          class="size-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
      </span>
    </button>
  </div>
{/if}
