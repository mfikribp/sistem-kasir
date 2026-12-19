<script lang="ts">
  import type { KasirProduct } from '../types';
  import ProductCard from './ProductCard.svelte';

  interface Props {
    items: readonly KasirProduct[];
    onselect?: (product: KasirProduct) => void;
  }

  let { items, onselect }: Props = $props();
</script>

<ul class="grid grid-cols-2 gap-2.5 p-3.5">
  {#each items as product (product.id)}
    <li class="flex">
      <ProductCard {product} {onselect} />
    </li>
  {/each}
</ul>
