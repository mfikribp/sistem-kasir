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
  class="card-surface hover:bg-brand-soft/25 active:bg-brand-soft/45 flex min-h-17 items-center gap-3 rounded-2xl p-2.5 transition-[transform,background-color] active:scale-[0.99] motion-reduce:transition-none {product.isActive
    ? ''
    : 'opacity-70'}"
>
  <div
    class="bg-brand-soft flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl"
  >
    {#if showImage}
      <img
        src={product.thumbUrl}
        alt=""
        width="48"
        height="48"
        loading="lazy"
        decoding="async"
        class="h-full w-full rounded-xl object-cover outline-1 -outline-offset-1 outline-black/10"
        onerror={() => (imageFailed = true)}
      />
    {:else}
      <span class="text-brand/75 text-lg font-bold" aria-hidden="true">{initial}</span>
    {/if}
  </div>

  <div class="min-w-0 flex-1">
    <p class="text-ink line-clamp-2 text-sm leading-5 font-semibold tracking-tight">
      {product.name}
    </p>
    <div class="mt-1 flex flex-wrap items-center gap-1.5">
      <span
        class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums {outOfStock
          ? 'bg-danger-soft text-danger'
          : 'bg-stock-bg text-ink'}"
      >
        {stockText}
      </span>
      {#if product.sku}
        <span class="text-muted truncate text-xs">SKU {product.sku}</span>
      {/if}
    </div>
  </div>

  <div class="flex shrink-0 flex-col items-end gap-1">
    <p class="text-brand text-sm font-bold tabular-nums">{formatRupiah(product.price)}</p>
    {#if !product.isActive}
      <Badge tone="neutral">Arsip</Badge>
    {/if}
    {#if outOfStock}
      <Badge tone="danger">Habis</Badge>
    {/if}
  </div>
</a>
