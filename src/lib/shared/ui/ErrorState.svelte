<script lang="ts">
  import Button from './Button.svelte';

  interface Props {
    message: string;
    title?: string;
    onretry?: () => void;
    /** true selama pemuatan ulang berjalan (tombol nonaktif, ada spinner). */
    retrying?: boolean;
  }

  let { message, title = 'Gagal memuat data', onretry, retrying = false }: Props = $props();
</script>

<div role="alert" class="flex flex-col items-center gap-2.5 px-6 py-12 text-center">
  <div
    class="bg-danger-soft text-danger mb-1 flex size-12 items-center justify-center rounded-2xl"
    aria-hidden="true"
  >
    <svg
      class="size-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4M12 16h.01" />
    </svg>
  </div>
  <p class="text-ink text-lg font-semibold tracking-tight">{title}</p>
  <p class="text-muted max-w-xs text-sm leading-relaxed">{message}</p>
  {#if onretry}
    <div class="mt-2">
      <Button variant="secondary" loading={retrying} onclick={onretry}>Coba lagi</Button>
    </div>
  {/if}
</div>
