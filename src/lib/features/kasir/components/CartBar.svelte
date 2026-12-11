<script lang="ts">
  import Button from '$shared/ui/Button.svelte';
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
    class="border-line fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 border-t bg-white"
  >
    <div class="mx-auto flex max-w-xl items-center gap-3 px-4 py-2">
      <div class="min-w-0 flex-1">
        <p class="text-muted text-sm">{count} barang</p>
        <p class="text-ink text-lg font-bold tabular-nums">{formatRupiah(total)}</p>
      </div>
      <Button onclick={onopen}>Lihat keranjang</Button>
    </div>
  </div>
{/if}
