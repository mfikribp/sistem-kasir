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

<div role="alert" class="flex flex-col items-center gap-3 px-6 py-10 text-center">
  <p class="text-lg font-semibold text-ink">{title}</p>
  <p class="max-w-sm text-base text-muted">{message}</p>
  {#if onretry}
    <Button variant="secondary" loading={retrying} onclick={onretry}>Coba lagi</Button>
  {/if}
</div>
