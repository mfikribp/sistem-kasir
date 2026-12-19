<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { parseQty, qtyErrorMessage } from '../utils/qty';
  import { normalizeQtyInput, normalizeRupiahInput, rupiahErrorMessage } from './angka-input';
  import { createId } from './ids';

  interface Props extends Omit<
    HTMLInputAttributes,
    'id' | 'value' | 'type' | 'inputmode' | 'class' | 'oninput' | 'onblur'
  > {
    label: string;
    /** 'qty' = jumlah barang (koma desimal), 'rupiah' = bilangan bulat dengan titik ribuan */
    mode?: 'qty' | 'rupiah';
    /** Hanya untuk mode qty: false untuk satuan pcs (bilangan bulat). */
    allowDecimal?: boolean;
    /** Teks yang tampil di input. Ubah jadi angka lewat parseQty / parseRupiah. */
    value?: string;
    /** Satuan di kanan input, contoh "meter". */
    suffix?: string;
    hint?: string;
    error?: string;
    id?: string;
    class?: string;
  }

  let {
    label,
    mode = 'qty',
    allowDecimal = true,
    value = $bindable(''),
    suffix = '',
    hint = '',
    error = '',
    id,
    class: className = '',
    ...rest
  }: Props = $props();

  const autoId = createId('angka');
  const inputId = $derived(id ?? autoId);
  const errorId = $derived(`${inputId}-error`);
  const hintId = $derived(`${inputId}-hint`);

  let touched = $state(false);

  // Pesan error qty (setelah kolom ditinggalkan) dan rupiah (segera tampil jika ada koma).
  const parsedError = $derived.by(() => {
    if (value === '') return '';
    if (mode === 'rupiah') {
      if (!touched && !value.includes(',')) return '';
      return rupiahErrorMessage(value);
    }
    if (!touched) return '';
    const result = parseQty(value, { allowDecimal });
    return result.ok ? '' : qtyErrorMessage(result.error);
  });
  const shownError = $derived(error || parsedError);
  const describedBy = $derived(shownError ? errorId : hint ? hintId : undefined);
  const inputMode = $derived(mode === 'qty' && allowDecimal ? 'decimal' : 'numeric');

  const inputClass = $derived(
    [
      'h-12 w-full rounded-xl border bg-surface text-base text-ink tabular-nums transition-[border-color,box-shadow]',
      'placeholder:text-muted focus:border-brand focus:ring-brand-ring focus:ring-3 focus:outline-none disabled:bg-paper disabled:opacity-60',
      mode === 'rupiah' ? 'pl-10' : 'pl-3.5',
      suffix ? 'pr-16' : 'pr-3.5',
      shownError ? 'border-danger focus:border-danger focus:ring-danger/20' : 'border-line',
      className
    ]
      .filter(Boolean)
      .join(' ')
  );

  function handleInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    const element = event.currentTarget;
    const next =
      mode === 'rupiah'
        ? normalizeRupiahInput(element.value, value)
        : normalizeQtyInput(element.value, value);
    // Wajib: kalau ketikan ditolak, `value` tidak berubah dan Svelte tidak menyentuh DOM.
    element.value = next;
    value = next;
  }

  function handleBlur() {
    touched = true;
  }
</script>

<div class="flex flex-col gap-1.5">
  <label for={inputId} class="text-sm font-medium text-ink">{label}</label>
  <div class="relative">
    {#if mode === 'rupiah'}
      <span
        aria-hidden="true"
        class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-muted"
        >Rp</span
      >
    {/if}
    <input
      {...rest}
      id={inputId}
      type="text"
      inputmode={inputMode}
      autocomplete="off"
      {value}
      class={inputClass}
      aria-invalid={shownError ? 'true' : undefined}
      aria-describedby={describedBy}
      oninput={handleInput}
      onblur={handleBlur}
    />
    {#if suffix}
      <span
        class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-base text-muted"
        >{suffix}</span
      >
    {/if}
  </div>
  {#if shownError}
    <p id={errorId} role="alert" class="text-sm text-danger">{shownError}</p>
  {:else if hint}
    <p id={hintId} class="text-sm text-muted">{hint}</p>
  {/if}
</div>
