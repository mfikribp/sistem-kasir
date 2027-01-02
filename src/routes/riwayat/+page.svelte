<script lang="ts">
  import { listTodayTransactions, voidTransaction } from '$lib/features/kasir/api';
  import HistoryDetailSheet from '$lib/features/kasir/components/HistoryDetailSheet.svelte';
  import HistoryRow from '$lib/features/kasir/components/HistoryRow.svelte';
  import { summarizeTodayHistory } from '$lib/features/kasir/history';
  import type { TransactionRecord } from '$lib/features/kasir/types';
  import Button from '$shared/ui/Button.svelte';
  import EmptyState from '$shared/ui/EmptyState.svelte';
  import ErrorState from '$shared/ui/ErrorState.svelte';
  import Spinner from '$shared/ui/Spinner.svelte';
  import { showToast } from '$shared/ui/toast.svelte';
  import { formatDateId, todayJakarta } from '$shared/utils/date';
  import { getErrorMessage, MSG_NETWORK, MSG_UNKNOWN } from '$shared/utils/errors';
  import { untrack } from 'svelte';

  let transactions = $state.raw<TransactionRecord[]>([]);
  let loading = $state(true);
  let error = $state('');
  let selectedId = $state<string | null>(null);
  let detailOpen = $state(false);

  const selected = $derived(transactions.find((trx) => trx.id === selectedId) ?? null);
  const summary = $derived(summarizeTodayHistory(transactions));
  const todayLabel = $derived(formatDateId(todayJakarta()));

  async function loadTransactions() {
    loading = true;
    error = '';
    try {
      transactions = await listTodayTransactions();
    } catch (err) {
      error = getErrorMessage(err, err instanceof Error && err.message ? err.message : MSG_UNKNOWN);
    } finally {
      loading = false;
    }
  }

  function openDetail(trx: TransactionRecord) {
    selectedId = trx.id;
    detailOpen = true;
  }

  async function handleVoid(transactionId: string, reason: string) {
    await voidTransaction(transactionId, reason);
    await loadTransactions();
    showToast('Transaksi dibatalkan dan stok dikembalikan', 'success');
  }

  $effect(() => {
    untrack(() => {
      void loadTransactions();
    });
  });
</script>

<svelte:head>
  <title>Riwayat · Kasir Toko</title>
</svelte:head>

<div class="pointer-events-none sticky top-0 z-10 px-3.5 pt-2.5 pb-1.5">
  <div
    class="glass-bar pointer-events-auto flex items-center justify-between gap-3 rounded-[22px] px-3.5 py-2.5"
  >
    <div class="min-w-0">
      <h1 class="text-ink text-lg font-bold tracking-tight">Riwayat hari ini</h1>
      <p class="text-muted truncate text-xs font-medium">
        {todayLabel}
        {#if transactions.length > 0}
          · {summary.completedCount} selesai{#if summary.voidedCount > 0}
            · {summary.voidedCount} dibatalkan
          {/if}
        {/if}
      </p>
    </div>
    <Button
      variant="secondary"
      size="sm"
      loading={loading && transactions.length > 0}
      onclick={() => void loadTransactions()}
    >
      Muat ulang
    </Button>
  </div>
</div>

<section aria-label="Daftar transaksi hari ini" aria-busy={loading}>
  {#if loading && transactions.length === 0}
    <div class="flex justify-center py-16">
      <Spinner size={28} label="Memuat riwayat transaksi" />
    </div>
  {:else if error && transactions.length === 0}
    <ErrorState
      title={error === MSG_NETWORK ? 'Tidak ada koneksi' : undefined}
      message={error}
      onretry={() => void loadTransactions()}
      retrying={loading}
    />
  {:else if transactions.length === 0}
    <EmptyState
      icon="receipt"
      title="Belum ada transaksi hari ini"
      description="Transaksi yang selesai di halaman Kasir akan muncul di sini."
    />
  {:else}
    {#if error}
      <p role="alert" class="text-danger px-4 pt-3 text-sm">{error}</p>
    {/if}
    <ul class="flex flex-col gap-2 p-4">
      {#each transactions as trx (trx.id)}
        <HistoryRow transaction={trx} onselect={openDetail} />
      {/each}
    </ul>
  {/if}
</section>

<HistoryDetailSheet bind:open={detailOpen} transaction={selected} onvoid={handleVoid} />
