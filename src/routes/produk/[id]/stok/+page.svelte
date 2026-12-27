<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { getProduk, listStockMovements } from '$lib/features/produk/api';
  import StockDialog from '$lib/features/produk/components/StockDialog.svelte';
  import {
    formatDeltaMilli,
    movementReasonLabel,
    type StockMovementItem
  } from '$lib/features/produk/movements';
  import type { ProdukItem } from '$lib/features/produk/types';
  import Badge from '$shared/ui/Badge.svelte';
  import Button from '$shared/ui/Button.svelte';
  import EmptyState from '$shared/ui/EmptyState.svelte';
  import ErrorState from '$shared/ui/ErrorState.svelte';
  import Spinner from '$shared/ui/Spinner.svelte';
  import { formatDateTimeId } from '$shared/utils/date';
  import { getErrorMessage, MSG_NETWORK, MSG_UNKNOWN } from '$shared/utils/errors';
  import { formatQty } from '$shared/utils/qty';
  import { untrack } from 'svelte';

  const productId = $derived(page.params.id ?? '');

  let product = $state<ProdukItem | null>(null);
  let movements = $state.raw<StockMovementItem[]>([]);
  let hasMore = $state(false);
  let loading = $state(true);
  let loadingMore = $state(false);
  let error = $state('');
  let moreError = $state('');
  let stockOpen = $state(false);
  let generation = 0;

  function errorText(err: unknown): string {
    return getErrorMessage(err, err instanceof Error && err.message ? err.message : MSG_UNKNOWN);
  }

  async function loadInitial(id: string) {
    const gen = ++generation;
    loading = true;
    loadingMore = false;
    error = '';
    moreError = '';
    try {
      const found = await getProduk(id);
      if (gen !== generation) return;
      product = found;
      if (!found) {
        movements = [];
        hasMore = false;
        return;
      }
      const pageData = await listStockMovements(id, { offset: 0 });
      if (gen !== generation) return;
      movements = pageData.items;
      hasMore = pageData.hasMore;
    } catch (err) {
      if (gen !== generation) return;
      error = errorText(err);
    } finally {
      if (gen === generation) loading = false;
    }
  }

  async function loadMore() {
    if (!product || !hasMore || loading || loadingMore) return;
    const gen = generation;
    loadingMore = true;
    moreError = '';
    try {
      const pageData = await listStockMovements(product.id, { offset: movements.length });
      if (gen !== generation) return;
      const seen = new Set(movements.map((m) => m.id));
      movements = [...movements, ...pageData.items.filter((m) => !seen.has(m.id))];
      hasMore = pageData.hasMore;
    } catch (err) {
      if (gen !== generation) return;
      moreError = errorText(err);
    } finally {
      if (gen === generation) loadingMore = false;
    }
  }

  async function handleStockUpdated(newStockMilli: number) {
    if (!product) return;
    product = { ...product, stockMilli: newStockMilli };
    try {
      const pageData = await listStockMovements(product.id, { offset: 0 });
      movements = pageData.items;
      hasMore = pageData.hasMore;
    } catch {
      // Abaikan error muat ulang senyap; stok terbaru sudah tampil.
    }
  }

  $effect(() => {
    const id = productId;
    untrack(() => {
      void loadInitial(id);
    });
  });
</script>

<svelte:head>
  <title>Riwayat stok · Kasir Toko</title>
</svelte:head>

<div class="pointer-events-none sticky top-0 z-10 px-3.5 pt-2.5 pb-1.5">
  <div class="glass-bar pointer-events-auto flex items-center gap-2 rounded-full px-2 py-1">
    <a
      href={resolve('/produk/[id]', { id: productId })}
      class="text-brand-strong hover:bg-brand-soft/60 inline-flex min-h-11 min-w-11 items-center rounded-full px-2.5 text-sm font-semibold transition-colors"
    >
      ← Kembali
    </a>
    <h1 class="text-ink truncate text-base font-bold tracking-tight">Riwayat stok</h1>
  </div>
</div>

{#if loading}
  <div class="flex justify-center py-16">
    <Spinner size={28} label="Memuat riwayat stok" />
  </div>
{:else if error}
  <ErrorState
    title={error === MSG_NETWORK ? 'Tidak ada koneksi' : undefined}
    message={error}
    onretry={() => void loadInitial(productId)}
    retrying={loading}
  />
{:else if !product}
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
  <div class="flex flex-col gap-4 p-4">
    <div
      class="border-line flex items-center justify-between gap-3 rounded-lg border bg-white px-3 py-2.5"
    >
      <div class="min-w-0">
        <p class="text-ink truncate text-sm font-semibold">{product.name}</p>
        <p class="text-muted text-sm tabular-nums">
          Stok saat ini: <strong class="text-ink"
            >{formatQty(product.stockMilli)} {product.unit}</strong
          >
        </p>
      </div>
      <Button variant="secondary" onclick={() => (stockOpen = true)}>Ubah stok</Button>
    </div>

    {#if movements.length === 0}
      <EmptyState
        title="Belum ada pergerakan stok"
        description="Penambahan, pengurangan, penjualan, dan void akan tercatat di sini."
      />
    {:else}
      <ul class="flex flex-col gap-2">
        {#each movements as item (item.id)}
          {@const isPositive = item.deltaMilli > 0}
          <li class="border-line flex flex-col gap-1.5 rounded-lg border bg-white p-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <Badge tone={isPositive ? 'brand' : 'neutral'}>
                  {movementReasonLabel(item.reason)}
                </Badge>
              </div>
              <span
                class="shrink-0 text-base font-bold tabular-nums {isPositive
                  ? 'text-brand'
                  : 'text-danger'}"
              >
                {formatDeltaMilli(item.deltaMilli, product.unit)}
              </span>
            </div>

            <div class="flex items-center justify-between gap-2 text-sm">
              <span class="text-muted">
                Stok setelah: <strong class="text-ink tabular-nums"
                  >{formatQty(item.stockAfterMilli)} {product.unit}</strong
                >
              </span>
              <span class="text-muted truncate text-xs">{item.createdByName}</span>
            </div>

            {#if item.note}
              <p class="text-ink text-xs">{item.note}</p>
            {/if}

            <p class="text-muted text-xs">{formatDateTimeId(item.createdAt)}</p>
          </li>
        {/each}
      </ul>

      {#if hasMore}
        <div class="pt-1">
          {#if moreError}
            <ErrorState
              title="Gagal memuat lagi"
              message={moreError}
              onretry={() => void loadMore()}
              retrying={loadingMore}
            />
          {:else}
            <Button
              variant="secondary"
              fullWidth
              loading={loadingMore}
              onclick={() => void loadMore()}
            >
              Muat lebih banyak
            </Button>
          {/if}
        </div>
      {/if}
    {/if}
  </div>

  <StockDialog bind:open={stockOpen} {product} onupdated={handleStockUpdated} />
{/if}
