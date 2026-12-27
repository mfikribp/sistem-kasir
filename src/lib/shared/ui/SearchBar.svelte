<script lang="ts">
  import { createId } from './ids';

  interface Props {
    value?: string;
    placeholder?: string;
    label?: string;
    onclear?: () => void;
    id?: string;
  }

  let {
    value = $bindable(''),
    placeholder = 'Cari nama atau SKU...',
    label = 'Cari barang',
    onclear,
    id
  }: Props = $props();

  const autoId = createId('search');
  const inputId = $derived(id ?? autoId);

  function clear() {
    value = '';
    onclear?.();
  }
</script>

<div
  class="search-glass relative flex items-center rounded-full transition-[background-color,border-color,box-shadow]"
>
  <label for={inputId} class="sr-only">{label}</label>
  <svg
    class="text-brand-strong pointer-events-none absolute left-4 size-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
  <input
    id={inputId}
    type="search"
    bind:value
    {placeholder}
    autocomplete="off"
    autocapitalize="off"
    spellcheck={false}
    enterkeyhint="search"
    class="text-ink placeholder:text-muted h-12 w-full rounded-full border-0 bg-transparent py-0 pr-12 pl-11.5 text-base focus:outline-none [&::-webkit-search-cancel-button]:hidden"
  />
  {#if value}
    <button
      type="button"
      aria-label="Hapus pencarian"
      onclick={clear}
      class="text-muted hover:text-ink hover:bg-brand-soft/60 absolute right-1 flex size-10 items-center justify-center rounded-full transition-colors"
    >
      <svg
        class="size-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  {/if}
</div>
