<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { getProduk, updateProduk } from '$lib/features/produk/api';
  import ProductForm from '$lib/features/produk/components/ProductForm.svelte';
  import StockDialog from '$lib/features/produk/components/StockDialog.svelte';
  import { valuesFromProduk } from '$lib/features/produk/form';
  import type { ProdukItem, ProdukPayload } from '$lib/features/produk/types';
  import Button from '$shared/ui/Button.svelte';
  import EmptyState from '$shared/ui/EmptyState.svelte';
  import ErrorState from '$shared/ui/ErrorState.svelte';
  import Spinner from '$shared/ui/Spinner.svelte';
  import { showToast } from '$shared/ui/toast.svelte';
  import { getErrorMessage, MSG_NETWORK, MSG_UNKNOWN } from '$shared/utils/errors';
  import { formatQty } from '$shared/utils/qty';
  import { untrack } from 'svelte';

  const productId = $derived(page.params.id ?? '');

  let item = $state<ProdukItem | null>(null);
  let loading = $state(true);
  let error = $state('');
  let stockOpen = $state(false);
  let generation = 0;

  async function load(id: string) {
    const gen = ++generation;
    loading = true;
    error = '';
    try {
      const result = await getProduk(id);
      if (gen !== generation) return;
      item = result;
    } catch (err) {
      if (gen !== generation) return;
      item = null;
      error = getErrorMessage(err, err instanceof Error && err.message ? err.message : MSG_UNKNOWN);
    } finally {
      if (gen === generation) loading = false;
    }
  }

  async function handleSubmit(payload: ProdukPayload) {
    if (!item) return;
    await updateProduk(item.id, payload);
    showToast('Barang disimpan', 'success');
    await goto(resolve('/produk'));
  }

  function handleStockUpdated(newStockMilli: number) {
    if (!item) return;
    item = { ...item, stockMilli: newStockMilli };
  }

  $effect(() => {
    const id = productId;
    untrack(() => {
      void load(id);
    });
  });
</script>

<svelte:head>
  <title>Ubah barang · Kasir Toko</title>
</svelte:head>

<div class="border-line flex items-center gap-2 border-b bg-white px-4 py-2">
  <a
    href={resolve('/produk')}
    class="text-brand inline-flex min-h-11 min-w-11 items-center rounded-lg px-2 text-sm font-medium"
  >
    ← Kembali
  </a>
  <h1 class="text-ink truncate text-base font-semibold">Ubah barang</h1>
</div>

{#if loading}
  <div class="flex justify-center py-16">
    <Spinner size={28} label="Memuat barang" />
  </div>
{:else if error}
  <ErrorState
    title={error === MSG_NETWORK ? 'Tidak ada koneksi' : undefined}
    message={error}
    onretry={() => {
      void load(productId);
    }}
    retrying={loading}
  />
{:else if !item}
  <EmptyState
    title="Barang tidak ditemukan"
    description="Barang tidak tersedia atau alamat yang dibuka tidak valid."
  >
    {#snippet action()}
      <a
        href={resolve('/produk')}
        class="border-line bg-paper text-ink inline-flex min-h-12 items-center justify-center rounded-lg border px-4 text-base font-medium"
      >
        Kembali ke daftar
      </a>
    {/snippet}
  </EmptyState>
{:else}
  <div class="px-4 py-4">
    <div
      class="border-line bg-paper mb-4 flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
    >
      <div class="min-w-0">
        <p class="text-muted text-sm">Stok saat ini</p>
        <p class="text-ink text-base font-semibold tabular-nums">
          {formatQty(item.stockMilli)}
          {item.unit}
        </p>
      </div>
      <Button variant="secondary" onclick={() => (stockOpen = true)}>Ubah stok</Button>
    </div>

    {#key item.id}
      <ProductForm
        initialValues={valuesFromProduk(item)}
        unitLockedTo={item.stockMilli > 0 ? item.unit : undefined}
        onsubmit={handleSubmit}
      />
    {/key}
  </div>

  <StockDialog bind:open={stockOpen} product={item} onupdated={handleStockUpdated} />
{/if}
