<script lang="ts">
  import { resolve } from '$app/paths';
  import Badge from '$shared/ui/Badge.svelte';
  import { formatRupiah } from '$shared/utils/money';
  import { formatQty } from '$shared/utils/qty';
  import type { ProdukItem } from '../types';

  interface Props {
    product: ProdukItem;
  }

  let { product }: Props = $props();

  let imageFailed = $state(false);

  const outOfStock = $derived(product.stockMilli <= 0);
  const stockText = $derived(`Stok ${formatQty(product.stockMilli)} ${product.unit}`);
  const showImage = $derived(product.thumbUrl !== null && !imageFailed);
  const initial = $derived([...product.name][0]?.toUpperCase() ?? '?');
</script>

<a
  href={resolve('/produk/[id]', { id: product.id })}
  class="hover:bg-brand-soft/40 active:bg-brand-soft/60 flex min-h-16 items-center gap-3 px-4 py-3 {product.isActive
    ? ''
    : 'opacity-70'}"
>
  <div
    class="bg-brand-soft flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg"
  >
    {#if showImage}
      <img
        src={product.thumbUrl}
        alt=""
        width="48"
        height="48"
        loading="lazy"
        decoding="async"
        class="h-full w-full object-cover"
        onerror={() => (imageFailed = true)}
      />
    {:else}
      <span class="text-brand text-lg font-semibold" aria-hidden="true">{initial}</span>
    {/if}
  </div>

  <div class="min-w-0 flex-1">
    <p class="text-ink line-clamp-2 text-sm leading-5 font-medium">{product.name}</p>
    {#if product.sku}
      <p class="text-muted truncate text-xs">SKU {product.sku}</p>
    {/if}
    <p class="text-muted text-sm">{stockText}</p>
  </div>

  <div class="flex shrink-0 flex-col items-end gap-1">
    <p class="text-ink text-base font-semibold">{formatRupiah(product.price)}</p>
    {#if !product.isActive}
      <Badge tone="neutral">Arsip</Badge>
    {/if}
    {#if outOfStock}
      <Badge tone="danger">Habis</Badge>
    {/if}
  </div>
</a>
