<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Spinner from './Spinner.svelte';

  type Variant = 'primary' | 'secondary' | 'danger';
  type Size = 'sm' | 'md';

  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'class' | 'disabled'> {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
    disabled?: boolean;
    fullWidth?: boolean;
    class?: string;
    children: Snippet;
  }

  let {
    variant = 'primary',
    size = 'md',
    type = 'button',
    loading = false,
    disabled = false,
    fullWidth = false,
    class: className = '',
    children,
    ...rest
  }: Props = $props();

  const base =
    'inline-flex min-w-11 items-center justify-center gap-2 rounded-xl font-semibold select-none transition-[background-color,transform,box-shadow,opacity] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100';

  const sizes: Record<Size, string> = {
    sm: 'min-h-11 px-3.5 text-sm',
    md: 'min-h-12 px-4 text-base'
  };

  const variants: Record<Variant, string> = {
    primary: 'bg-brand text-white shadow-xs hover:bg-brand-hover active:bg-brand-hover',
    secondary: 'border border-line bg-surface text-ink hover:bg-paper active:bg-paper',
    danger: 'bg-danger text-white shadow-xs hover:bg-danger/90 active:bg-danger/85'
  };

  // Saat loading tombol ikut nonaktif, jadi klik ganda tidak mungkin.
  const inactive = $derived(disabled || loading);
  const classes = $derived(
    [base, sizes[size], variants[variant], fullWidth ? 'w-full' : '', className]
      .filter(Boolean)
      .join(' ')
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
