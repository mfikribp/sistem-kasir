<script lang="ts">
  import Badge from '$shared/ui/Badge.svelte';
  import { formatRupiah } from '$shared/utils/money';
  import { formatQty } from '$shared/utils/qty';
  import type { KasirProduct } from '../types';

  interface Props {
    product: KasirProduct;
    onselect?: (product: KasirProduct) => void;
  }

  let { product, onselect }: Props = $props();

  let imageFailed = $state(false);

  const outOfStock = $derived(product.stockMilli <= 0);
  const stockText = $derived(`Stok ${formatQty(product.stockMilli)} ${product.unit}`);
  const showImage = $derived(product.thumbUrl !== null && !imageFailed);
  const initial = $derived([...product.name][0]?.toUpperCase() ?? '?');
</script>

<button
  type="button"
  disabled={outOfStock}
  onclick={() => onselect?.(product)}
  class="border-line bg-paper enabled:active:bg-brand-soft flex h-full min-h-11 w-full flex-col overflow-hidden rounded-xl border text-left transition-colors disabled:cursor-not-allowed motion-reduce:transition-none"
>
  <div
    class="bg-brand-soft relative flex aspect-square w-full items-center justify-center {outOfStock
      ? 'opacity-60'
      : ''}"
  >
    {#if showImage}
      <img
        src={product.thumbUrl}
        alt=""
        width="200"
        height="200"
        loading="lazy"
        decoding="async"
        class="h-full w-full object-cover"
        onerror={() => (imageFailed = true)}
      />
    {:else}
      <span class="text-brand text-3xl font-semibold" aria-hidden="true">{initial}</span>
    {/if}
    {#if outOfStock}
      <span class="absolute top-2 left-2">
        <Badge tone="danger">Habis</Badge>
      </span>
    {/if}
  </div>

  <div class="flex flex-1 flex-col gap-1 p-3 {outOfStock ? 'opacity-60' : ''}">
    <p class="text-ink line-clamp-2 min-h-10 text-sm leading-5 font-medium">{product.name}</p>
    <p class="text-ink text-base font-semibold">{formatRupiah(product.price)}</p>
    <p class="text-muted text-sm">{stockText}</p>
  </div>
</button>
