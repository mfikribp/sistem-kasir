<script lang="ts">
  import BottomSheet from '$shared/ui/BottomSheet.svelte';
  import Button from '$shared/ui/Button.svelte';
  import Input from '$shared/ui/Input.svelte';
  import InputAngka from '$shared/ui/InputAngka.svelte';
  import { showToast } from '$shared/ui/toast.svelte';
  import { formatQty, parseQty } from '$shared/utils/qty';
  import { adjustStock } from '../api';
  import {
    MAX_STOCK_NOTE_LENGTH,
    STOCK_REASONS,
    mapStockError,
    previewStockMilli,
    validateStockAdjustment
  } from '../stock';
  import type { ProdukItem, StockAdjustReason, StockDirection } from '../types';

  interface Props {
    open?: boolean;
    product: ProdukItem;
    onupdated?: (newStockMilli: number) => void;
  }

  let { open = $bindable(false), product, onupdated }: Props = $props();

  let direction = $state<StockDirection>('add');
  let qtyText = $state('');
  let reason = $state<StockAdjustReason>('restock');
  let note = $state('');
  let qtyError = $state('');
  let lastInvalidQty = $state<string | null>(null);
  let submitError = $state('');
  let submitting = $state(false);

  // Reset form tiap kali dialog dibuka atau barang berganti.
  $effect(() => {
    const id = product.id;
    if (open && id) {
      direction = 'add';
      qtyText = '';
      reason = 'restock';
      note = '';
      qtyError = '';
      lastInvalidQty = null;
      submitError = '';
      submitting = false;
    }
  });

  const previewMilli = $derived(
    previewStockMilli(product.stockMilli, product.allowDecimal, direction, qtyText)
  );

  const negativeError = $derived.by(() => {
    if (direction !== 'subtract' || qtyText.trim() === '') return '';
    const parsed = parseQty(qtyText, { allowDecimal: product.allowDecimal });
    if (!parsed.ok) return '';
    return product.stockMilli - parsed.milli < 0 ? 'Stok tidak boleh menjadi negatif' : '';
  });

  const shownQtyError = $derived(
    (qtyError && qtyText === lastInvalidQty ? qtyError : '') || negativeError
  );

  function setDirection(next: StockDirection) {
    direction = next;
    qtyError = '';
    lastInvalidQty = null;
    submitError = '';
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (submitting) return;

    qtyError = '';
    lastInvalidQty = null;
    submitError = '';

    const result = validateStockAdjustment({
      currentStockMilli: product.stockMilli,
      allowDecimal: product.allowDecimal,
      direction,
      qtyText,
      reason,
      note
    });

    if (!result.ok) {
      if (result.error.startsWith('Catatan')) {
        submitError = result.error;
      } else {
        qtyError = result.error;
        lastInvalidQty = qtyText;
      }
      return;
    }

    submitting = true;
    try {
      const newStockMilli = await adjustStock({
        productId: product.id,
        deltaMilli: result.deltaMilli,
        reason: result.reason,
        note: result.note
      });
      open = false;
      showToast('Stok diperbarui', 'success');
      onupdated?.(newStockMilli);
    } catch (err) {
      submitError = mapStockError(err);
    } finally {
      submitting = false;
    }
  }
</script>

<BottomSheet bind:open title="Ubah stok">
  <form class="flex flex-col gap-4" novalidate onsubmit={handleSubmit}>
    <div class="border-line rounded-lg border bg-white px-3 py-2.5">
      <p class="text-ink truncate text-sm font-semibold">{product.name}</p>
      <p class="text-muted text-sm tabular-nums">
        Stok saat ini: <strong class="text-ink"
          >{formatQty(product.stockMilli)} {product.unit}</strong
        >
        {#if previewMilli !== null}
          <span> → </span>
          <strong class="text-brand">{formatQty(previewMilli)} {product.unit}</strong>
        {/if}
      </p>
    </div>

    <div class="grid grid-cols-2 gap-2" role="group" aria-label="Arah perubahan stok">
      <button
        type="button"
        aria-pressed={direction === 'add'}
        disabled={submitting}
        onclick={() => setDirection('add')}
        class="min-h-11 rounded-lg border text-sm font-medium transition-colors {direction === 'add'
          ? 'border-brand bg-brand-soft text-brand'
          : 'border-line text-ink bg-white'}"
      >
        + Tambah stok
      </button>
      <button
        type="button"
        aria-pressed={direction === 'subtract'}
        disabled={submitting}
        onclick={() => setDirection('subtract')}
        class="min-h-11 rounded-lg border text-sm font-medium transition-colors {direction ===
        'subtract'
          ? 'border-brand bg-brand-soft text-brand'
          : 'border-line text-ink bg-white'}"
      >
        - Kurangi stok
      </button>
    </div>

    <InputAngka
      label="Jumlah"
      mode="qty"
      allowDecimal={product.allowDecimal}
      suffix={product.unit}
      bind:value={qtyText}
      error={shownQtyError}
      placeholder={product.allowDecimal ? '0,5' : '1'}
      hint={product.allowDecimal ? 'Boleh desimal (maks 3 angka)' : 'Bilangan bulat'}
      disabled={submitting}
      enterkeyhint="done"
    />

    <div class="flex flex-col gap-1.5">
      <span class="text-ink text-sm font-medium">Alasan</span>
      <div class="flex flex-wrap gap-2" role="group" aria-label="Alasan perubahan stok">
        {#each STOCK_REASONS as item (item.value)}
          <button
            type="button"
            aria-pressed={reason === item.value}
            disabled={submitting}
            onclick={() => (reason = item.value)}
            class="min-h-11 rounded-lg border px-3 text-sm font-medium transition-colors {reason ===
            item.value
              ? 'border-brand bg-brand-soft text-brand'
              : 'border-line text-ink bg-white'}"
          >
            {item.label}
          </button>
        {/each}
      </div>
    </div>

    <Input
      label="Catatan (opsional)"
      bind:value={note}
      maxlength={MAX_STOCK_NOTE_LENGTH}
      placeholder="Contoh: kiriman supplier"
      disabled={submitting}
    />

    {#if submitError}
      <div
        role="alert"
        class="border-danger/30 bg-danger/10 text-danger rounded-lg border px-3 py-2.5 text-sm"
      >
        {submitError}
      </div>
    {/if}

    <div class="border-line bg-paper sticky bottom-0 -mx-4 mt-2 border-t px-4 pt-3 pb-1">
      <Button type="submit" fullWidth loading={submitting}>Simpan stok</Button>
    </div>
  </form>
</BottomSheet>
