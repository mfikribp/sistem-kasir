<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import {
    getProduk,
    removeProdukImage,
    setProdukActive,
    updateProduk,
    uploadProdukImage
  } from '$lib/features/produk/api';
  import ProductForm, {
    type UploadProgressFn
  } from '$lib/features/produk/components/ProductForm.svelte';
  import StockDialog from '$lib/features/produk/components/StockDialog.svelte';
  import { valuesFromProduk } from '$lib/features/produk/form';
  import type { ProdukImageAction } from '$lib/features/produk/image';
  import type { ProdukItem, ProdukPayload } from '$lib/features/produk/types';
  import Badge from '$shared/ui/Badge.svelte';
  import BottomSheet from '$shared/ui/BottomSheet.svelte';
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
  let archiveConfirmOpen = $state(false);
  let archiving = $state(false);
  let archiveError = $state('');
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

  async function handleSubmit(
    payload: ProdukPayload,
    imageAction: ProdukImageAction,
    onProgress: UploadProgressFn
  ) {
    if (!item) return;
    await updateProduk(item.id, payload);
    const oldPaths = { thumbPath: item.thumbPath, imagePath: item.imagePath };
    if (imageAction.type === 'replace') {
      await uploadProdukImage(item.id, imageAction.compressed, oldPaths, onProgress);
    } else if (imageAction.type === 'remove') {
      await removeProdukImage(item.id, oldPaths);
    }
    showToast('Barang disimpan', 'success');
    await goto(resolve('/produk'));
  }

  function handleStockUpdated(newStockMilli: number) {
    if (!item) return;
    item = { ...item, stockMilli: newStockMilli };
  }

  function openArchiveConfirm() {
    archiveError = '';
    archiveConfirmOpen = true;
  }

  async function handleToggleActive() {
    if (!item || archiving) return;
    const nextActive = !item.isActive;
    archiving = true;
    archiveError = '';
    try {
      await setProdukActive(item.id, nextActive);
      item = { ...item, isActive: nextActive };
      archiveConfirmOpen = false;
      showToast(nextActive ? 'Barang diaktifkan kembali' : 'Barang diarsipkan', 'success');
    } catch (err) {
      archiveError = getErrorMessage(
        err,
        err instanceof Error && err.message ? err.message : MSG_UNKNOWN
      );
    } finally {
      archiving = false;
    }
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

<div class="pointer-events-none sticky top-0 z-10 px-3.5 pt-2.5 pb-1.5">
  <div
    class="glass-bar pointer-events-auto flex items-center justify-between gap-2 rounded-full px-2 py-1 pr-3.5"
  >
    <div class="flex min-w-0 items-center gap-2">
      <a
        href={resolve('/produk')}
        class="text-brand-strong hover:bg-brand-soft/60 inline-flex min-h-11 min-w-11 shrink-0 items-center rounded-full px-2.5 text-sm font-semibold transition-colors"
      >
        ← Kembali
      </a>
      <h1 class="text-ink truncate text-base font-bold tracking-tight">Ubah barang</h1>
    </div>
    {#if item && !item.isActive}
      <Badge tone="neutral">Arsip</Badge>
    {/if}
  </div>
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
      class="border-line-strong/60 bg-stock-bg mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5"
    >
      <div class="min-w-0">
        <p class="text-muted text-sm">Stok saat ini</p>
        <p class="text-ink text-base font-semibold tabular-nums">
          {formatQty(item.stockMilli)}
          {item.unit}
        </p>
      </div>
      <div class="flex items-center gap-2">
        <a
          href={resolve('/produk/[id]/stok', { id: item.id })}
          class="border-line text-ink hover:bg-brand-soft/40 inline-flex min-h-11 items-center justify-center rounded-lg border bg-white px-3 text-sm font-medium"
        >
          Riwayat stok
        </a>
        <Button variant="secondary" onclick={() => (stockOpen = true)}>Ubah stok</Button>
      </div>
    </div>

    {#key item.id}
      <ProductForm
        initialValues={valuesFromProduk(item)}
        initialImageUrl={item.imageUrl ?? item.thumbUrl}
        unitLockedTo={item.stockMilli > 0 ? item.unit : undefined}
        onsubmit={handleSubmit}
      />
    {/key}

    <div class="border-line mt-6 border-t pt-5">
      {#if item.isActive}
        <Button variant="danger" fullWidth onclick={openArchiveConfirm}>Arsipkan barang</Button>
        <p class="text-muted mt-2 text-xs">
          Barang arsip tidak muncul di Kasir, tetapi riwayat transaksi tetap tersimpan.
        </p>
      {:else}
        <Button variant="secondary" fullWidth onclick={openArchiveConfirm}>
          Aktifkan kembali barang
        </Button>
      {/if}
    </div>
  </div>

  <StockDialog bind:open={stockOpen} product={item} onupdated={handleStockUpdated} />

  <BottomSheet
    bind:open={archiveConfirmOpen}
    dismissible={!archiving}
    title={item.isActive ? 'Arsipkan barang?' : 'Aktifkan kembali barang?'}
  >
    <div class="flex flex-col gap-4">
      <p class="text-ink text-sm">
        {#if item.isActive}
          <strong>{item.name}</strong> tidak akan muncul di halaman Kasir dan tidak bisa dijual sampai
          diaktifkan kembali.
        {:else}
          <strong>{item.name}</strong> akan muncul kembali di halaman Kasir dan siap dijual.
        {/if}
      </p>

      {#if archiveError}
        <p role="alert" class="text-danger text-sm">{archiveError}</p>
      {/if}

      <div class="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          disabled={archiving}
          onclick={() => (archiveConfirmOpen = false)}
        >
          Batal
        </Button>
        <Button
          variant={item.isActive ? 'danger' : 'primary'}
          loading={archiving}
          onclick={handleToggleActive}
        >
          {item.isActive ? 'Ya, arsipkan' : 'Ya, aktifkan'}
        </Button>
      </div>
    </div>
  </BottomSheet>
{/if}
