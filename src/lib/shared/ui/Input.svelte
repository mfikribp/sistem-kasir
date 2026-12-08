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
      'h-12 w-full rounded-lg border bg-paper px-3 text-base text-ink',
      'placeholder:text-muted disabled:opacity-50',
      error ? 'border-danger' : 'border-line',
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
