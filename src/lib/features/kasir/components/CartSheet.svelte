<script lang="ts">
  import BottomSheet from '$shared/ui/BottomSheet.svelte';
  import Button from '$shared/ui/Button.svelte';
  import EmptyState from '$shared/ui/EmptyState.svelte';
  import { showToast } from '$shared/ui/toast.svelte';
  import { formatRupiah } from '$shared/utils/money';
  import { cartErrorMessage } from '../stores/cart';
  import { cart } from '../stores/cart.svelte';
  import CartItemRow from './CartItemRow.svelte';

  interface Props {
    open?: boolean;
    onpay?: () => void;
  }

  let { open = $bindable(false), onpay }: Props = $props();

  function handleQty(productId: string, qtyText: string) {
    const error = cart.setQty(productId, qtyText);
    if (error) showToast(cartErrorMessage(error), 'error');
  }
</script>

<BottomSheet bind:open title="Keranjang">
  {#if cart.count === 0}
    <EmptyState
      icon="box"
      title="Keranjang kosong"
      description="Ketuk barang di daftar untuk menambahkannya."
    />
  {:else}
    <ul class="divide-line divide-y">
      {#each cart.items as item (item.productId)}
        <CartItemRow {item} onqty={handleQty} onremove={(id) => cart.remove(id)} />
      {/each}
    </ul>
    <div
      class="border-line bg-surface sticky bottom-0 -mx-4 mt-2 flex items-center justify-between gap-3 border-t px-4 py-3.5"
    >
      <div class="min-w-0 leading-tight">
        <p class="text-muted text-xs font-medium">Total belanja</p>
        <p class="text-ink text-xl font-bold tracking-tight tabular-nums">
          {formatRupiah(cart.total)}
        </p>
      </div>
      {#if onpay}
        <Button class="px-6" onclick={onpay}>Bayar</Button>
      {/if}
    </div>
  {/if}
</BottomSheet>
