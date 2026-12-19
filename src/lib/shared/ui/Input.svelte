<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { createId } from './ids';

  interface Props extends Omit<HTMLInputAttributes, 'id' | 'value' | 'class'> {
    label: string;
    value?: string;
    error?: string;
    hint?: string;
    id?: string;
    class?: string;
  }

  let {
    label,
    value = $bindable(''),
    error = '',
    hint = '',
    id,
    type = 'text',
    class: className = '',
    oninput,
    ...rest
  }: Props = $props();

  const autoId = createId('input');
  const inputId = $derived(id ?? autoId);
  const errorId = $derived(`${inputId}-error`);
  const hintId = $derived(`${inputId}-hint`);
  const describedBy = $derived(error ? errorId : hint ? hintId : undefined);

  const inputClass = $derived(
    [
      'h-12 w-full rounded-xl border bg-surface px-3.5 text-base text-ink transition-[border-color,box-shadow]',
      'placeholder:text-muted focus:border-brand focus:ring-brand-ring focus:ring-3 focus:outline-none disabled:bg-paper disabled:opacity-60',
      error ? 'border-danger focus:border-danger focus:ring-danger/20' : 'border-line',
      className
    ]
      .filter(Boolean)
      .join(' ')
  );

  function handleInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    value = event.currentTarget.value;
    oninput?.(event);
  }
</script>

<div class="flex flex-col gap-1.5">
  <label for={inputId} class="text-sm font-medium text-ink">{label}</label>
  <input
    {...rest}
    id={inputId}
    {type}
    {value}
    class={inputClass}
    aria-invalid={error ? 'true' : undefined}
    aria-describedby={describedBy}
    oninput={handleInput}
  />
  {#if error}
    <p id={errorId} role="alert" class="text-sm text-danger">{error}</p>
  {:else if hint}
    <p id={hintId} class="text-sm text-muted">{hint}</p>
  {/if}
</div>
