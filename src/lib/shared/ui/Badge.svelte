<script lang="ts">
  import type { Snippet } from 'svelte';

  type Tone = 'neutral' | 'brand' | 'danger';

  interface Props {
    tone?: Tone;
    children: Snippet;
  }

  let { tone = 'neutral', children }: Props = $props();

  const tones: Record<Tone, string> = {
    neutral: 'border border-line bg-paper text-muted',
    brand: 'bg-brand-soft text-brand',
    danger: 'bg-danger/10 text-danger'
  };
</script>

<span
  class="inline-flex min-h-6 items-center rounded-full px-2.5 text-sm font-medium {tones[tone]}"
>
  {@render children()}
</span>
