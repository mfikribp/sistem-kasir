<script lang="ts">
  import BottomSheet from '$shared/ui/BottomSheet.svelte';
  import EmptyState from '$shared/ui/EmptyState.svelte';
  import { showToast } from '$shared/ui/toast.svelte';
  import { formatRupiah } from '$shared/utils/money';
  import { cartErrorMessage } from '../stores/cart';
  import { cart } from '../stores/cart.svelte';
  import CartItemRow from './CartItemRow.svelte';

  interface Props {
    open?: boolean;
  }

  let { open = $bindable(false) }: Props = $props();

  function handleQty(productId: string, qtyText: string) {
    const error = cart.setQty(productId, qtyText);
    if (error) showToast(cartErrorMessage(error), 'error');
  }
</script>

<BottomSheet bind:open title="Keranjang">
  {#if cart.count === 0}
    <EmptyState
      title="Keranjang kosong"
      description="Ketuk barang di daftar untuk menambahkannya."
    />
  {:else}
    <ul>
      {#each cart.items as item (item.productId)}
        <CartItemRow {item} onqty={handleQty} onremove={(id) => cart.remove(id)} />
      {/each}
    </ul>
    <div
      class="border-line bg-paper sticky bottom-0 -mx-4 flex items-center justify-between border-t px-4 py-3"
    >
      <span class="text-muted text-base">Total</span>
      <span class="text-ink text-xl font-bold tabular-nums">{formatRupiah(cart.total)}</span>
    </div>
  {/if}
</BottomSheet>
