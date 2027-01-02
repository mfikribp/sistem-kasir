<script lang="ts">
  import { getDailyReport } from '$lib/features/laporan/api';
  import { shareOrDownloadReportCsv } from '$lib/features/laporan/export-csv';
  import type { DailyReport, DailyReportTransaction } from '$lib/features/laporan/types';
  import Badge from '$shared/ui/Badge.svelte';
  import BottomSheet from '$shared/ui/BottomSheet.svelte';
  import Button from '$shared/ui/Button.svelte';
  import EmptyState from '$shared/ui/EmptyState.svelte';
  import ErrorState from '$shared/ui/ErrorState.svelte';
  import Spinner from '$shared/ui/Spinner.svelte';
  import { showToast } from '$shared/ui/toast.svelte';
  import { addDays, formatDateId, todayJakarta } from '$shared/utils/date';
  import { getErrorMessage, MSG_NETWORK, MSG_UNKNOWN } from '$shared/utils/errors';
  import { formatRupiah } from '$shared/utils/money';
  import { formatQty } from '$shared/utils/qty';
  import { untrack } from 'svelte';

  type ReportTab = 'transactions' | 'recap';

  let selectedDate = $state(todayJakarta());
  let report = $state<DailyReport | null>(null);
  let loading = $state(true);
  let error = $state('');
  let exporting = $state(false);
  let activeTab = $state<ReportTab>('transactions');
  let selectedTrx = $state<DailyReportTransaction | null>(null);
  let detailOpen = $state(false);
  let generation = 0;

  const formattedDate = $derived(formatDateId(selectedDate));
  const today = todayJakarta();
  const atToday = $derived(selectedDate >= today);

  function errorText(err: unknown): string {
    return getErrorMessage(err, err instanceof Error && err.message ? err.message : MSG_UNKNOWN);
  }

  async function loadReport(date: string) {
    const gen = ++generation;
    loading = true;
    error = '';
    try {
      const data = await getDailyReport(date);
      if (gen !== generation) return;
      report = data;
    } catch (err) {
      if (gen !== generation) return;
      report = null;
      error = errorText(err);
    } finally {
      if (gen === generation) loading = false;
    }
  }

  function shiftDate(days: number) {
    if (days > 0 && atToday) return;
    selectedDate = addDays(selectedDate, days);
  }

  function openDetail(trx: DailyReportTransaction) {
    selectedTrx = trx;
    detailOpen = true;
  }

  async function handleExport() {
    if (!report || exporting || report.transactions.length === 0) return;
    exporting = true;
    try {
      const outcome = await shareOrDownloadReportCsv(report);
      if (outcome === 'downloaded') {
        showToast(`Laporan ${report.date} diunduh`, 'success');
      } else if (outcome === 'shared') {
        showToast('Laporan siap dibagikan', 'success');
      }
    } catch (err) {
      showToast(errorText(err), 'error');
    } finally {
      exporting = false;
    }
  }

  $effect(() => {
    const date = selectedDate;
    untrack(() => {
      void loadReport(date);
    });
  });
</script>

<svelte:head>
  <title>Laporan · Kasir Toko</title>
</svelte:head>

<div class="pointer-events-none sticky top-0 z-10 px-3.5 pt-2.5 pb-1.5">
  <div class="glass-bar pointer-events-auto flex flex-col gap-2.5 rounded-[22px] p-3">
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <h1 class="text-ink text-lg font-bold tracking-tight">Laporan harian</h1>
        <p class="text-muted truncate text-xs font-medium">{formattedDate} (WIB)</p>
      </div>
      <Button
        variant="primary"
        size="sm"
        loading={exporting}
        disabled={loading || !report || report.transactions.length === 0}
        onclick={handleExport}
      >
        Bagikan CSV
      </Button>
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        aria-label="Hari sebelumnya"
        onclick={() => shiftDate(-1)}
        class="border-line bg-surface text-ink hover:bg-paper flex size-11 shrink-0 items-center justify-center rounded-xl border transition-colors active:scale-[0.96]"
      >
        <svg
          class="size-4.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <input
        type="date"
        aria-label="Pilih tanggal laporan"
        max={today}
        bind:value={selectedDate}
        class="border-line bg-surface text-ink focus:border-brand focus:ring-brand-ring h-11 min-w-0 flex-1 rounded-xl border px-3 text-base font-medium focus:ring-3 focus:outline-none"
      />
      <button
        type="button"
        aria-label="Hari berikutnya"
        disabled={atToday}
        onclick={() => shiftDate(1)}
        class="border-line bg-surface text-ink hover:bg-paper flex size-11 shrink-0 items-center justify-center rounded-xl border transition-colors active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface disabled:active:scale-100"
      >
        <svg
          class="size-4.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>
    </div>
  </div>
</div>

<section aria-label="Ringkasan dan detail laporan" aria-busy={loading} class="p-3.5">
  {#if loading && !report}
    <div class="flex justify-center py-16">
      <Spinner size={28} label="Memuat laporan" />
    </div>
  {:else if error && !report}
    <ErrorState
      title={error === MSG_NETWORK ? 'Tidak ada koneksi' : undefined}
      message={error}
      onretry={() => void loadReport(selectedDate)}
      retrying={loading}
    />
  {:else if report}
    <div class="flex flex-col gap-3.5 {loading ? 'opacity-60' : ''}">
      {#if error}
        <p role="alert" class="text-danger text-sm">{error}</p>
      {/if}

      <div class="glass-primary rounded-2xl p-4 text-white">
        <p class="text-xs font-medium text-white/80">Total omzet (selesai)</p>
        <p class="mt-1 text-3xl font-bold tracking-tight tabular-nums">
          {formatRupiah(report.summary.total)}
        </p>
        <div class="mt-3.5 grid grid-cols-3 gap-2 border-t border-white/20 pt-3 text-sm">
          <div class="min-w-0">
            <p class="text-xs text-white/75">Transaksi</p>
            <p class="font-bold tabular-nums">
              {report.summary.transactionCount}
              {#if report.summary.voidedCount > 0}
                <span class="block text-xs font-medium text-amber-200">
                  {report.summary.voidedCount} void
                </span>
              {/if}
            </p>
          </div>
          <div class="min-w-0">
            <p class="text-xs text-white/75">Tunai</p>
            <p class="truncate font-bold tabular-nums">
              {formatRupiah(report.summary.cashTotal)}
            </p>
          </div>
          <div class="min-w-0">
            <p class="text-xs text-white/75">Non tunai</p>
            <p class="truncate font-bold tabular-nums">
              {formatRupiah(report.summary.nonCashTotal)}
            </p>
          </div>
        </div>
      </div>

      <div class="segment-track grid grid-cols-2 gap-1" role="tablist" aria-label="Bagian laporan">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'transactions'}
          onclick={() => (activeTab = 'transactions')}
          class="min-h-10 rounded-[10px] text-sm font-semibold transition-all {activeTab ===
          'transactions'
            ? 'segment-pill-active'
            : 'text-muted hover:text-ink'}"
        >
          Transaksi ({report.transactions.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'recap'}
          onclick={() => (activeTab = 'recap')}
          class="min-h-10 rounded-[10px] text-sm font-semibold transition-all {activeTab === 'recap'
            ? 'segment-pill-active'
            : 'text-muted hover:text-ink'}"
        >
          Rekap barang ({report.productRecap.length})
        </button>
      </div>

      {#if activeTab === 'transactions'}
        {#if report.transactions.length === 0}
          <EmptyState
            icon="receipt"
            title="Belum ada transaksi"
            description={`Tidak ada transaksi pada ${formattedDate}.`}
          />
        {:else}
          <ul class="flex flex-col gap-2">
            {#each report.transactions as trx (trx.id)}
              {@const isVoided = trx.status === 'voided'}
              <li>
                <button
                  type="button"
                  onclick={() => openDetail(trx)}
                  class="card-surface hover:bg-brand-soft/30 flex w-full flex-col gap-1.5 rounded-2xl p-3.5 text-left transition-[transform,background-color] active:scale-[0.99] motion-reduce:transition-none {isVoided
                    ? 'opacity-70'
                    : ''}"
                >
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-muted min-w-0 truncate text-xs font-medium">
                      <span class="text-ink text-sm font-bold tabular-nums">#{trx.trxNo}</span>
                      <span> · {trx.time} · {trx.cashierName}</span>
                    </p>
                    <Badge tone={isVoided ? 'danger' : 'brand'}>
                      {isVoided ? 'Dibatalkan' : 'Selesai'}
                    </Badge>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-muted text-sm">
                      {trx.items.length} barang ·
                      {trx.paymentMethod === 'cash' ? 'Tunai' : 'Non tunai'}
                    </span>
                    <span
                      class="text-base font-bold tabular-nums {isVoided
                        ? 'text-muted line-through'
                        : 'text-ink'}"
                    >
                      {formatRupiah(trx.total)}
                    </span>
                  </div>
                  {#if isVoided && trx.voidReason}
                    <p class="text-danger truncate text-xs font-medium">Alasan: {trx.voidReason}</p>
                  {/if}
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      {:else if report.productRecap.length === 0}
        <EmptyState
          icon="box"
          title="Belum ada penjualan barang"
          description="Rekap barang hanya menghitung transaksi yang selesai (tidak dibatalkan)."
        />
      {:else}
        <ul class="card-surface divide-line divide-y overflow-hidden rounded-2xl">
          {#each report.productRecap as row (row.productId)}
            <li class="flex items-center justify-between gap-3 px-4 py-3.5">
              <div class="min-w-0">
                <p class="text-ink truncate text-sm font-semibold tracking-tight">
                  {row.productName}
                </p>
                <p class="text-muted text-xs tabular-nums">
                  Terjual: {formatQty(row.qtyTotalMilli)}
                  {row.unit}
                </p>
              </div>
              <span class="text-brand shrink-0 text-sm font-bold tabular-nums">
                {formatRupiah(row.revenue)}
              </span>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}
</section>

<BottomSheet
  bind:open={detailOpen}
  title={selectedTrx ? `Transaksi #${selectedTrx.trxNo}` : 'Detail'}
>
  {#if selectedTrx}
    {@const isVoided = selectedTrx.status === 'voided'}
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between gap-2">
        <Badge tone={isVoided ? 'danger' : 'brand'}>
          {isVoided ? 'Dibatalkan' : 'Selesai'}
        </Badge>
        <span class="text-muted text-sm">{formattedDate}, {selectedTrx.time}</span>
      </div>

      <div class="card-surface flex flex-col gap-1 rounded-2xl p-3.5 text-sm">
        <div class="flex justify-between gap-2">
          <span class="text-muted">Kasir</span>
          <span class="text-ink font-medium">{selectedTrx.cashierName}</span>
        </div>
        <div class="flex justify-between gap-2">
          <span class="text-muted">Pembayaran</span>
          <span class="text-ink font-medium">
            {selectedTrx.paymentMethod === 'cash' ? 'Tunai' : 'Non tunai'}
          </span>
        </div>
      </div>

      <div class="card-surface overflow-hidden rounded-2xl">
        <ul class="divide-line divide-y">
          {#each selectedTrx.items as item, idx (`${item.productName}-${idx}`)}
            <li class="flex items-start justify-between gap-3 px-3 py-2.5 text-sm">
              <div class="min-w-0">
                <p class="text-ink font-medium">{item.productName}</p>
                <p class="text-muted text-xs tabular-nums">
                  {formatQty(item.qtyMilli)}
                  {item.unit} × {formatRupiah(item.unitPrice)}
                </p>
              </div>
              <span class="text-ink shrink-0 font-semibold tabular-nums">
                {formatRupiah(item.subtotal)}
              </span>
            </li>
          {/each}
        </ul>
      </div>

      <div class="card-surface flex flex-col gap-1.5 rounded-2xl p-3.5 text-sm">
        <div class="flex items-center justify-between gap-2">
          <span class="text-ink font-semibold">Total</span>
          <span
            class="text-lg font-bold tabular-nums {isVoided
              ? 'text-muted line-through'
              : 'text-ink'}"
          >
            {formatRupiah(selectedTrx.total)}
          </span>
        </div>
        {#if selectedTrx.paymentMethod === 'cash' && selectedTrx.amountReceived !== null}
          <div class="text-muted flex justify-between gap-2">
            <span>Uang diterima</span>
            <span class="tabular-nums">{formatRupiah(selectedTrx.amountReceived)}</span>
          </div>
          <div class="text-muted flex justify-between gap-2">
            <span>Kembalian</span>
            <span class="tabular-nums">{formatRupiah(selectedTrx.changeAmount ?? 0)}</span>
          </div>
        {/if}
      </div>

      {#if isVoided && selectedTrx.voidReason}
        <div class="border-danger/30 bg-danger/10 text-danger rounded-2xl border p-3.5 text-sm">
          <p class="font-semibold">Transaksi dibatalkan (void)</p>
          <p>Alasan: {selectedTrx.voidReason}</p>
        </div>
      {/if}
    </div>
  {/if}
</BottomSheet>
