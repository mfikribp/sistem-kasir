<script lang="ts">
  import type { ProdukItem } from '../types';
  import ProductRow from './ProductRow.svelte';

  interface Props {
    items: readonly ProdukItem[];
  }

  let { items }: Props = $props();
</script>

<ul class="flex flex-col gap-2 p-3.5">
  {#each items as product (product.id)}
    <li>
      <ProductRow {product} />
    </li>
  {/each}
</ul>
