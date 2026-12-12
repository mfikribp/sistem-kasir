<script lang="ts">
  import type { ProdukItem } from '../types';
  import ProductRow from './ProductRow.svelte';

  interface Props {
    items: readonly ProdukItem[];
  }

  let { items }: Props = $props();
</script>

<ul class="divide-line divide-y">
  {#each items as product (product.id)}
    <li>
      <ProductRow {product} />
    </li>
  {/each}
</ul>
