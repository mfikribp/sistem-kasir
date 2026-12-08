<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Spinner from './Spinner.svelte';

  type Variant = 'primary' | 'secondary' | 'danger';

  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'class' | 'disabled'> {
    variant?: Variant;
    loading?: boolean;
    disabled?: boolean;
    fullWidth?: boolean;
    class?: string;
    children: Snippet;
  }

  let {
    variant = 'primary',
    type = 'button',
    loading = false,
    disabled = false,
    fullWidth = false,
    class: className = '',
    children,
    ...rest
  }: Props = $props();

  const base =
    'inline-flex h-12 min-w-12 items-center justify-center gap-2 rounded-lg px-4 text-base font-medium select-none transition-colors motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50';

  const variants: Record<Variant, string> = {
    primary: 'bg-brand text-paper hover:bg-brand/90 active:bg-brand/80',
    secondary: 'border border-line bg-paper text-ink hover:bg-brand-soft active:bg-brand-soft',
    danger: 'bg-danger text-paper hover:bg-danger/90 active:bg-danger/80'
  };

  // Saat loading tombol ikut nonaktif, jadi klik ganda tidak mungkin.
  const inactive = $derived(disabled || loading);
  const classes = $derived(
    [base, variants[variant], fullWidth ? 'w-full' : '', className].filter(Boolean).join(' ')
  );
</script>

<button
  {...rest}
  {type}
  class={classes}
  disabled={inactive}
  aria-busy={loading ? 'true' : undefined}
>
  {#if loading}
    <Spinner size={18} />
  {/if}
  {@render children()}
</button>
