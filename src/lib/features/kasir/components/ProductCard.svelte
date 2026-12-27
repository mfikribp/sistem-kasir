<script lang="ts">
  import Badge from '$shared/ui/Badge.svelte';
  import { formatRupiah } from '$shared/utils/money';
  import { formatQty } from '$shared/utils/qty';
  import { cart } from '../stores/cart.svelte';
  import type { KasirProduct } from '../types';

  interface Props {
    product: KasirProduct;
    onselect?: (product: KasirProduct) => void;
  }

  let { product, onselect }: Props = $props();

  let imageFailed = $state(false);

  const outOfStock = $derived(product.stockMilli <= 0);
  const stockText = $derived(`${formatQty(product.stockMilli)} ${product.unit}`);
  const showImage = $derived(product.thumbUrl !== null && !imageFailed);
  const initial = $derived([...product.name][0]?.toUpperCase() ?? '?');
  const inCartItem = $derived(cart.items.find((item) => item.productId === product.id));
  const inCartBadge = $derived(inCartItem ? formatQty(inCartItem.qtyMilli) : '');
</script>

<button
  type="button"
  disabled={outOfStock}
  onclick={() => onselect?.(product)}
  class="card-surface flex h-full w-full flex-col overflow-hidden rounded-2xl p-1.5 text-left transition-[transform,box-shadow,background-color] enabled:active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed {inCartItem
    ? 'ring-brand ring-2'
    : ''}"
>
  <div
    class="bg-brand-soft relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl {outOfStock
      ? 'opacity-55'
      : ''}"
  >
    {#if showImage}
      <img
        src={product.thumbUrl}
        alt=""
        width="200"
        height="150"
        loading="lazy"
        decoding="async"
        class="h-full w-full rounded-xl object-cover outline-1 -outline-offset-1 outline-black/10"
        onerror={() => (imageFailed = true)}
      />
    {:else}
      <span class="text-brand/70 text-3xl font-bold tracking-tight" aria-hidden="true">
        {initial}
      </span>
    {/if}
    {#if outOfStock}
      <span class="absolute top-2 left-2">
        <Badge tone="danger">Habis</Badge>
      </span>
    {:else if inCartBadge}
      <span
        class="bg-brand absolute top-2 right-2 inline-flex min-h-6 min-w-6 items-center justify-center rounded-full px-2 text-xs font-bold text-white shadow-sm tabular-nums"
        aria-label={`${inCartBadge} di keranjang`}
      >
        {inCartBadge}
      </span>
    {/if}
  </div>

  <div class="flex flex-1 flex-col gap-1 px-2 pt-2.5 pb-1.5 {outOfStock ? 'opacity-55' : ''}">
    <p class="text-ink line-clamp-2 min-h-10 text-sm leading-5 font-semibold tracking-tight">
      {product.name}
    </p>
    <div class="mt-auto flex items-baseline justify-between gap-1 pt-0.5">
      <p class="text-brand text-base font-bold tabular-nums">{formatRupiah(product.price)}</p>
    </div>
    <span
      class="mt-0.5 inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums {outOfStock
        ? 'bg-danger-soft text-danger'
        : 'bg-stock-bg text-ink'}"
    >
      {outOfStock ? 'Stok habis' : `Stok ${stockText}`}
    </span>
  </div>
</button>
