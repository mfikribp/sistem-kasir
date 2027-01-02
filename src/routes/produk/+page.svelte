<script lang="ts">
  import { resolve } from '$app/paths';
  import { listProduk } from '$lib/features/produk/api';
  import ProductList from '$lib/features/produk/components/ProductList.svelte';
  import type { ProductStatus, ProdukItem } from '$lib/features/produk/types';
  import Button from '$shared/ui/Button.svelte';
  import EmptyState from '$shared/ui/EmptyState.svelte';
  import ErrorState from '$shared/ui/ErrorState.svelte';
  import SearchBar from '$shared/ui/SearchBar.svelte';
  import Spinner from '$shared/ui/Spinner.svelte';
  import { getErrorMessage, MSG_NETWORK, MSG_UNKNOWN } from '$shared/utils/errors';
  import { untrack } from 'svelte';

  const SEARCH_DELAY_MS = 250;

  const STATUS_OPTIONS: { value: ProductStatus; label: string }[] = [
    { value: 'active', label: 'Aktif' },
    { value: 'archived', label: 'Arsip' }
  ];

  let search = $state('');
  let query = $state('');
  let status = $state<ProductStatus>('active');
  let items = $state.raw<ProdukItem[]>([]);
  let hasMore = $state(false);
  let loading = $state(true);
  let loadingMore = $state(false);
  let error = $state('');
  let moreError = $state('');
  let sentinel = $state<HTMLElement | null>(null);

  // Penanda permintaan terbaru: hasil permintaan lama dibuang bila kata kunci/filter sudah berganti.
  let generation = 0;

  function errorText(err: unknown): string {
    return getErrorMessage(err, err instanceof Error && err.message ? err.message : MSG_UNKNOWN);
  }

  async function loadFirst(q: string, st: ProductStatus) {
    const gen = ++generation;
    loading = true;
    loadingMore = false;
    error = '';
    moreError = '';
    try {
      const result = await listProduk({ search: q, status: st, offset: 0 });
      if (gen !== generation) return;
      items = result.items;
      hasMore = result.hasMore;
    } catch (err) {
      if (gen !== generation) return;
      items = [];
      hasMore = false;
      error = errorText(err);
    } finally {
      if (gen === generation) loading = false;
    }
  }

  async function loadMore() {
    if (!hasMore || loading || loadingMore || moreError) return;
    const gen = generation;
    loadingMore = true;
    try {
      const result = await listProduk({ search: query, status, offset: items.length });
      if (gen !== generation) return;
      const seen = new Set(items.map((p) => p.id));
      items = [...items, ...result.items.filter((p) => !seen.has(p.id))];
      hasMore = result.hasMore;
    } catch (err) {
      if (gen !== generation) return;
      moreError = errorText(err);
    } finally {
      if (gen === generation) loadingMore = false;
    }
  }

  function retryMore() {
    moreError = '';
    void loadMore();
  }

  function clearSearch() {
    search = '';
    query = '';
  }

  // Jeda ±250 ms: satu permintaan setelah berhenti mengetik, bukan per ketukan.
  $effect(() => {
    const value = search.trim();
    const timer = setTimeout(() => {
      query = value;
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  });

  // Muat halaman pertama saat halaman dibuka dan setiap kata kunci atau filter berganti.
  $effect(() => {
    const q = query;
    const st = status;
    untrack(() => {
      void loadFirst(q, st);
    });
  });

  // Infinite scroll: muat 30 baris berikutnya saat penjaga di dasar daftar terlihat.
  $effect(() => {
    const count = items.length;
    if (!sentinel || count === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  });
</script>

<svelte:head>
  <title>Produk · Kasir Toko</title>
</svelte:head>

<div class="pointer-events-none sticky top-0 z-10 flex flex-col gap-2 px-3.5 pt-2.5 pb-1.5">
  <div class="pointer-events-auto">
    <SearchBar
      bind:value={search}
      placeholder="Cari nama atau SKU..."
      label="Cari barang"
      onclear={clearSearch}
    />
  </div>

  <div class="glass-bar pointer-events-auto flex items-center gap-2 rounded-[20px] p-1.5">
    <div
      class="segment-track flex min-w-0 flex-1 gap-1"
      role="group"
      aria-label="Filter status barang"
    >
      {#each STATUS_OPTIONS as option (option.value)}
        <button
          type="button"
          aria-pressed={status === option.value}
          onclick={() => (status = option.value)}
          class="min-h-11 flex-1 rounded-[10px] text-sm font-semibold transition-all {status ===
          option.value
            ? 'segment-pill-active'
            : 'text-muted hover:text-ink'}"
        >
          {option.label}
        </button>
      {/each}
    </div>
    <a
      href={resolve('/produk/impor')}
      class="border-line text-ink hover:bg-paper inline-flex min-h-13 shrink-0 items-center justify-center rounded-xl border bg-surface px-3 text-sm font-semibold transition-colors"
    >
      Impor
    </a>
    <a
      href={resolve('/produk/baru')}
      class="bg-brand hover:bg-brand-hover inline-flex min-h-13 shrink-0 items-center justify-center gap-1 rounded-xl px-3.5 text-sm font-semibold text-white shadow-xs transition-[background-color,transform] active:scale-[0.98]"
    >
      <svg
        class="size-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.4"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
      <span>Tambah</span>
    </a>
  </div>
</div>

<section aria-label="Daftar barang" aria-busy={loading}>
  {#if loading && items.length === 0}
    <div class="flex justify-center py-16">
      <Spinner size={28} label="Memuat barang" />
    </div>
  {:else if error}
    <ErrorState
      title={error === MSG_NETWORK ? 'Tidak ada koneksi' : undefined}
      message={error}
      onretry={() => {
        void loadFirst(query, status);
      }}
      retrying={loading}
    />
  {:else if items.length === 0}
    {#if query}
      <EmptyState title="Barang tidak ditemukan" description={`Tidak ada hasil untuk "${query}".`}>
        {#snippet action()}
          <Button variant="secondary" onclick={clearSearch}>Hapus pencarian</Button>
        {/snippet}
      </EmptyState>
    {:else if status === 'archived'}
      <EmptyState
        icon="box"
        title="Belum ada barang arsip"
        description="Barang yang diarsipkan tampil di sini."
      />
    {:else}
      <EmptyState
        icon="box"
        title="Belum ada barang"
        description="Tambahkan barang pertama untuk mulai berjualan."
      >
        {#snippet action()}
          <a
            href={resolve('/produk/baru')}
            class="bg-brand text-paper hover:bg-brand/90 inline-flex min-h-12 items-center justify-center rounded-lg px-4 text-base font-medium"
          >
            Tambah barang
          </a>
        {/snippet}
      </EmptyState>
    {/if}
  {:else}
    <div class={loading ? 'opacity-60' : ''}>
      <ProductList {items} />
    </div>
    {#if hasMore}
      <div bind:this={sentinel} class="flex min-h-16 items-center justify-center pb-4">
        {#if moreError}
          <ErrorState
            title="Gagal memuat lagi"
            message={moreError}
            onretry={retryMore}
            retrying={loadingMore}
          />
        {:else}
          <Spinner label="Memuat barang berikutnya" />
        {/if}
      </div>
    {/if}
  {/if}
</section>
