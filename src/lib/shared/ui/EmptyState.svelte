<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    description?: string;
    action?: Snippet;
  }

  let { title, description = '', action }: Props = $props();
</script>

<div class="flex flex-col items-center gap-2 px-6 py-10 text-center">
  <p class="text-lg font-semibold text-ink">{title}</p>
  {#if description}
    <p class="max-w-sm text-base text-muted">{description}</p>
  {/if}
  {#if action}
    <div class="mt-3">
      {@render action()}
    </div>
  {/if}
</div>
