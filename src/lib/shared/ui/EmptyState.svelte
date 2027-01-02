<script lang="ts">
  import type { Snippet } from 'svelte';

  type IconName = 'search' | 'receipt' | 'box' | 'clock';

  interface Props {
    title: string;
    description?: string;
    icon?: IconName;
    action?: Snippet;
  }

  let { title, description = '', icon = 'search', action }: Props = $props();

  // Ikon mengikuti konteks supaya pesan kosong tidak selalu terlihat seperti pencarian.
  const icons: Record<IconName, string[]> = {
    search: ['M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z', 'M20.5 20.5l-4-4'],
    receipt: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M9 8h6', 'M9 12h6'],
    box: ['M12 3l9 5v8l-9 5-9-5V8z', 'M3 8l9 5 9-5', 'M12 13v8'],
    clock: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 7v5l3 2']
  };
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
      {#each icons[icon] as d (d)}
        <path {d} />
      {/each}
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
