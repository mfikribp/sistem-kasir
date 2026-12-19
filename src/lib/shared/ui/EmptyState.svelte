<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    description?: string;
    action?: Snippet;
  }

  let { title, description = '', action }: Props = $props();
</script>

<div class="flex flex-col items-center gap-2 px-6 py-12 text-center">
  <div
    class="bg-brand-soft text-brand mb-1 flex size-12 items-center justify-center rounded-2xl"
    aria-hidden="true"
  >
    <svg
      class="size-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  </div>
  <p class="text-ink text-lg font-semibold tracking-tight">{title}</p>
  {#if description}
    <p class="text-muted max-w-xs text-sm leading-relaxed">{description}</p>
  {/if}
  {#if action}
    <div class="mt-3">
      {@render action()}
    </div>
  {/if}
</div>
