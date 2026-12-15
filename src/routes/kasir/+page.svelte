<script lang="ts">
  import { checkout, listProducts } from '$lib/features/kasir/api';
  import {
    shouldRefreshProducts,
    toCheckoutError,
    type CheckoutReceipt
  } from '$lib/features/kasir/checkout';
  import CartBar from '$lib/features/kasir/components/CartBar.svelte';
  import CartSheet from '$lib/features/kasir/components/CartSheet.svelte';
  import CheckoutSuccessSheet from '$lib/features/kasir/components/CheckoutSuccessSheet.svelte';
  import PaymentSheet from '$lib/features/kasir/components/PaymentSheet.svelte';
  import ProductGrid from '$lib/features/kasir/components/ProductGrid.svelte';
  import type { PaymentConfirmPayload } from '$lib/features/kasir/payment';
  import { cartErrorMessage } from '$lib/features/kasir/stores/cart';
  import { cart } from '$lib/features/kasir/stores/cart.svelte';
  import type { KasirProduct } from '$lib/features/kasir/types';
  import Button from '$shared/ui/Button.svelte';
  import EmptyState from '$shared/ui/EmptyState.svelte';
  import ErrorState from '$shared/ui/ErrorState.svelte';
  import Input from '$shared/ui/Input.svelte';
  import Spinner from '$shared/ui/Spinner.svelte';
  import { showToast } from '$shared/ui/toast.svelte';
  import { getErrorMessage, MSG_NETWORK, MSG_UNKNOWN } from '$shared/utils/errors';
  import { tick, untrack } from 'svelte';

  const SEARCH_DELAY_MS = 250;

  let search = $state('');
  let query = $state('');
  let items = $state.raw<KasirProduct[]>([]);
  let hasMore = $state(false);
  let loading = $state(true);
  let loadingMore = $state(false);
  let error = $state('');
  let moreError = $state('');
  let sentinel = $state<HTMLElement | null>(null);
  let cartOpen = $state(false);
  let paymentOpen = $state(false);
  let checkoutSubmitting = $state(false);
  let checkoutError = $state('');
  let receipt = $state<CheckoutReceipt | null>(null);
  let successOpen = $state(false);

  // Penanda permintaan terbaru: hasil permintaan lama dibuang bila kata kunci sudah berganti.
  let generation = 0;

  function errorText(err: unknown): string {
    return getErrorMessage(err, err instanceof Error && err.message ? err.message : MSG_UNKNOWN);
  }

  async function loadFirst(q: string) {
    const gen = ++generation;
    loading = true;
    loadingMore = false;
    error = '';
    moreError = '';
    try {
      const result = await listProducts({ search: q, offset: 0 });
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
      const result = await listProducts({ search: query, offset: items.length });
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

  function handleSelect(product: KasirProduct) {
    const error = cart.add(product, '1');
    if (error) showToast(cartErrorMessage(error), 'error');
  }

  async function openPayment() {
    checkoutError = '';
    cartOpen = false;
    await tick();
    paymentOpen = true;
  }

  async function handlePaymentConfirm(payload: PaymentConfirmPayload) {
    if (checkoutSubmitting) return;
    checkoutSubmitting = true;
    checkoutError = '';
    try {
      const result = await checkout({
        items: cart.items,
        paymentMethod: payload.method,
        amountReceived: payload.amountReceived
      });
      cart.clear();
      paymentOpen = false;
      receipt = result;
      successOpen = true;
      void loadFirst(query);
    } catch (err) {
      const mapped = toCheckoutError(err);
      checkoutError = mapped.message;
      if (shouldRefreshProducts(mapped)) {
        void loadFirst(query);
      }
    } finally {
      checkoutSubmitting = false;
    }
  }

  // Jeda ±250 ms: satu permintaan setelah berhenti mengetik, bukan per ketukan.
  $effect(() => {
    const value = search.trim();
    const timer = setTimeout(() => {
      query = value;
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  });

  // Muat halaman pertama saat halaman dibuka dan setiap kata kunci berganti.
  $effect(() => {
    const q = query;
    untrack(() => {
      void loadFirst(q);
    });
  });

  // Infinite scroll: muat 30 baris berikutnya saat penjaga di dasar daftar terlihat.
  // Observer dipasang ulang tiap jumlah barang berubah agar tetap memuat bila penjaga masih terlihat.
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
  <title>Kasir · Kasir Toko</title>
</svelte:head>

<div class="border-line sticky top-0 z-10 border-b bg-white px-4 py-3">
  <div class="flex items-end gap-2">
    <div class="min-w-0 flex-1">
      <Input
        label="Cari barang"
        bind:value={search}
        placeholder="Nama atau SKU"
        autocomplete="off"
        autocapitalize="off"
        spellcheck={false}
        enterkeyhint="search"
      />
    </div>
    {#if search}
      <Button variant="secondary" aria-label="Hapus pencarian" onclick={clearSearch}>Hapus</Button>
    {/if}
  </div>
</div>

<section aria-label="Daftar barang" aria-busy={loading} class={cart.count > 0 ? 'pb-24' : ''}>
  {#if loading && items.length === 0}
    <div class="flex justify-center py-16">
      <Spinner size={28} label="Memuat barang" />
    </div>
  {:else if error}
    <ErrorState
      title={error === MSG_NETWORK ? 'Tidak ada koneksi' : undefined}
      message={error}
      onretry={() => {
        void loadFirst(query);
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
    {:else}
      <EmptyState
        title="Belum ada barang"
        description="Barang yang ditambahkan lewat menu Produk akan muncul di sini."
      />
    {/if}
  {:else}
    <div class={loading ? 'opacity-60' : ''}>
      <ProductGrid {items} onselect={handleSelect} />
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

<CartBar count={cart.count} total={cart.total} onopen={() => (cartOpen = true)} />
<CartSheet bind:open={cartOpen} onpay={openPayment} />
<PaymentSheet
  bind:open={paymentOpen}
  total={cart.total}
  submitting={checkoutSubmitting}
  error={checkoutError}
  onclearerror={() => (checkoutError = '')}
  onconfirm={handlePaymentConfirm}
/>
<CheckoutSuccessSheet bind:open={successOpen} {receipt} />
