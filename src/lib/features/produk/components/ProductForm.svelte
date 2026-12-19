<script lang="ts">
  import Button from '$shared/ui/Button.svelte';
  import Input from '$shared/ui/Input.svelte';
  import InputAngka from '$shared/ui/InputAngka.svelte';
  import { untrack } from 'svelte';
  import {
    MAX_NAME_LENGTH,
    MSG_UNIT_LOCKED,
    mapSaveError,
    validateInitialStock,
    validateProduk,
    type ProdukFormErrors,
    type ProdukFormField
  } from '../form';
  import type { ProdukImageAction } from '../image';
  import type { ProductUnit, ProdukFormValues, ProdukPayload } from '../types';
  import ProductImagePicker from './ProductImagePicker.svelte';

  export type UploadProgressFn = (percent: number, label: string) => void;

  interface Props {
    initialValues: ProdukFormValues;
    initialImageUrl?: string | null;
    unitLockedTo?: ProductUnit;
    showInitialStock?: boolean;
    submitLabel?: string;
    onsubmit: (
      payload: ProdukPayload,
      imageAction: ProdukImageAction,
      onProgress: UploadProgressFn,
      initialStockMilli: number
    ) => Promise<void>;
  }

  const UNIT_OPTIONS: { value: ProductUnit; label: string }[] = [
    { value: 'pcs', label: 'Pcs' },
    { value: 'meter', label: 'Meter' }
  ];

  let {
    initialValues,
    initialImageUrl = null,
    unitLockedTo,
    showInitialStock = false,
    submitLabel = 'Simpan',
    onsubmit
  }: Props = $props();

  let name = $state(untrack(() => initialValues.name));
  let sku = $state(untrack(() => initialValues.sku));
  let unit = $state<ProductUnit>(untrack(() => initialValues.unit));
  let price = $state(untrack(() => initialValues.price));
  let initialStock = $state('');
  let initialStockError = $state('');
  let imageAction = $state<ProdukImageAction>({ type: 'none' });
  let uploadProgress = $state<number | null>(null);
  let uploadLabel = $state('');

  let errors = $state<ProdukFormErrors>({});
  let lastInvalidPrice = $state<string | null>(null);
  let lastInvalidStock = $state<string | null>(null);
  let saveError = $state('');
  let submitting = $state(false);

  const priceError = $derived(errors.price && price === lastInvalidPrice ? errors.price : '');
  const shownStockError = $derived(
    initialStockError && initialStock === lastInvalidStock ? initialStockError : ''
  );

  function clearError(field: ProdukFormField) {
    saveError = '';
    if (errors[field]) {
      errors = { ...errors, [field]: undefined };
    }
  }

  function selectUnit(nextUnit: ProductUnit) {
    if (unitLockedTo !== undefined) return;
    unit = nextUnit;
    initialStockError = '';
    lastInvalidStock = null;
    clearError('unit');
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (submitting) return;

    saveError = '';
    const result = validateProduk({ name, sku, unit, price }, { unitLockedTo });
    const stockResult = showInitialStock
      ? validateInitialStock(initialStock, unit === 'meter')
      : { ok: true as const, milli: 0 };

    if (!result.ok || !stockResult.ok) {
      errors = result.ok ? {} : result.errors;
      lastInvalidPrice = !result.ok && result.errors.price ? price : null;
      initialStockError = stockResult.ok ? '' : stockResult.error;
      lastInvalidStock = stockResult.ok ? null : initialStock;
      return;
    }

    errors = {};
    lastInvalidPrice = null;
    initialStockError = '';
    lastInvalidStock = null;
    submitting = true;
    uploadProgress = null;
    uploadLabel = '';
    try {
      await onsubmit(
        result.payload,
        imageAction,
        (percent, label) => {
          uploadProgress = percent;
          uploadLabel = label;
        },
        stockResult.milli
      );
    } catch (err) {
      const info = mapSaveError(err);
      if (info.field === 'sku') {
        errors = { sku: info.message };
      } else {
        saveError = info.message;
      }
    } finally {
      submitting = false;
      uploadProgress = null;
      uploadLabel = '';
    }
  }
</script>

<form class="flex flex-col gap-4" novalidate onsubmit={handleSubmit}>
  <Input
    label="Nama barang"
    bind:value={name}
    error={errors.name ?? ''}
    maxlength={MAX_NAME_LENGTH}
    placeholder="Contoh: Kabel NYM 2x1,5"
    autocomplete="off"
    oninput={() => clearError('name')}
  />

  <Input
    label="SKU (opsional)"
    bind:value={sku}
    error={errors.sku ?? ''}
    placeholder="Contoh: KBL-015"
    autocomplete="off"
    autocapitalize="off"
    spellcheck={false}
    oninput={() => clearError('sku')}
  />

  <div class="flex flex-col gap-1.5">
    <span class="text-ink text-sm font-medium">Satuan</span>
    <div class="segment-track flex gap-1" role="group" aria-label="Pilih satuan barang">
      {#each UNIT_OPTIONS as option (option.value)}
        {@const selected = unit === option.value}
        <button
          type="button"
          aria-pressed={selected}
          disabled={unitLockedTo !== undefined}
          onclick={() => selectUnit(option.value)}
          class="min-h-10 flex-1 rounded-[10px] text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60 {selected
            ? 'segment-pill-active'
            : 'text-muted hover:text-ink'}"
        >
          {option.label}
        </button>
      {/each}
    </div>
    {#if errors.unit}
      <p role="alert" class="text-danger text-sm">{errors.unit}</p>
    {:else if unitLockedTo !== undefined}
      <p class="text-muted text-xs">{MSG_UNIT_LOCKED}</p>
    {:else}
      <p class="text-muted text-xs">Satuan meter otomatis mendukung jumlah desimal.</p>
    {/if}
  </div>

  <InputAngka
    label="Harga jual"
    mode="rupiah"
    bind:value={price}
    error={priceError}
    placeholder="0"
  />

  {#if showInitialStock}
    <InputAngka
      label="Stok awal (opsional)"
      mode="qty"
      allowDecimal={unit === 'meter'}
      suffix={unit}
      bind:value={initialStock}
      error={shownStockError}
      placeholder="0"
      hint={unit === 'meter'
        ? 'Kosongkan atau isi 0 bila stok belum ada. Boleh desimal (maks 3 angka).'
        : 'Kosongkan atau isi 0 bila stok belum ada. Bilangan bulat.'}
      disabled={submitting}
      enterkeyhint="next"
    />
  {/if}

  <ProductImagePicker
    initialUrl={initialImageUrl}
    disabled={submitting}
    {uploadProgress}
    {uploadLabel}
    onchange={(action) => (imageAction = action)}
  />

  {#if saveError}
    <div
      role="alert"
      class="bg-danger-soft text-danger rounded-2xl px-3.5 py-3 text-sm font-medium"
    >
      {saveError}
    </div>
  {/if}

  <div class="pt-2">
    <Button type="submit" variant="primary" fullWidth loading={submitting}>{submitLabel}</Button>
  </div>
</form>
