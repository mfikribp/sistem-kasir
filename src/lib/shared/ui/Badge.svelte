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
    brand: 'bg-brand-soft text-brand-strong',
    danger: 'bg-danger-soft text-danger'
  };
</script>

<span
  class="inline-flex min-h-6 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-tight {tones[
    tone
  ]}"
>
  {@render children()}
</span>
