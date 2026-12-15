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

<div class="border-line sticky top-0 z-10 flex flex-col gap-3 border-b bg-white px-4 py-3">
  <div class="flex items-center justify-between gap-2">
    <div class="min-w-0">
      <h1 class="text-ink text-lg font-semibold">Laporan harian</h1>
      <p class="text-muted truncate text-xs">{formattedDate} (WIB)</p>
    </div>
    <Button
      variant="primary"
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
      class="border-line text-ink hover:bg-brand-soft/40 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-white text-base font-semibold"
    >
      ←
    </button>
    <input
      type="date"
      aria-label="Pilih tanggal laporan"
      bind:value={selectedDate}
      class="border-line bg-paper text-ink h-11 min-w-0 flex-1 rounded-lg border px-3 text-base"
    />
    <button
      type="button"
      aria-label="Hari berikutnya"
      onclick={() => shiftDate(1)}
      class="border-line text-ink hover:bg-brand-soft/40 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-white text-base font-semibold"
    >
      →
    </button>
  </div>
</div>

<section aria-label="Ringkasan dan detail laporan" aria-busy={loading} class="p-4">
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
    <div class="flex flex-col gap-4 {loading ? 'opacity-60' : ''}">
      {#if error}
        <p role="alert" class="text-danger text-sm">{error}</p>
      {/if}

      <div class="border-line rounded-xl border bg-white p-4">
        <p class="text-muted text-xs font-medium">Total omzet (selesai)</p>
        <p class="text-ink mt-1 text-2xl font-bold tabular-nums">
          {formatRupiah(report.summary.total)}
        </p>
        <div class="border-line mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-sm">
          <div>
            <p class="text-muted text-xs">Transaksi</p>
            <p class="text-ink font-semibold tabular-nums">
              {report.summary.transactionCount}
              {#if report.summary.voidedCount > 0}
                <span class="text-danger text-xs font-normal">
                  ({report.summary.voidedCount} void)
                </span>
              {/if}
            </p>
          </div>
          <div>
            <p class="text-muted text-xs">Tunai</p>
            <p class="text-ink font-semibold tabular-nums">
              {formatRupiah(report.summary.cashTotal)}
            </p>
          </div>
          <div>
            <p class="text-muted text-xs">Non tunai</p>
            <p class="text-ink font-semibold tabular-nums">
              {formatRupiah(report.summary.nonCashTotal)}
            </p>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2" role="tablist" aria-label="Bagian laporan">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'transactions'}
          onclick={() => (activeTab = 'transactions')}
          class="min-h-11 rounded-xl border text-sm font-medium {activeTab === 'transactions'
            ? 'border-brand bg-brand text-white'
            : 'border-line text-ink bg-white'}"
        >
          Transaksi ({report.transactions.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'recap'}
          onclick={() => (activeTab = 'recap')}
          class="min-h-11 rounded-xl border text-sm font-medium {activeTab === 'recap'
            ? 'border-brand bg-brand text-white'
            : 'border-line text-ink bg-white'}"
        >
          Rekap barang ({report.productRecap.length})
        </button>
      </div>

      {#if activeTab === 'transactions'}
        {#if report.transactions.length === 0}
          <EmptyState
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
                  class="border-line hover:bg-brand-soft/40 flex w-full flex-col gap-1.5 rounded-lg border bg-white p-3 text-left transition-colors {isVoided
                    ? 'opacity-75'
                    : ''}"
                >
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-muted min-w-0 truncate text-sm">
                      <span class="text-ink font-semibold">#{trx.trxNo}</span>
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
                    <p class="text-danger truncate text-xs">Alasan: {trx.voidReason}</p>
                  {/if}
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      {:else if report.productRecap.length === 0}
        <EmptyState
          title="Belum ada penjualan barang"
          description="Rekap barang hanya menghitung transaksi yang selesai (tidak dibatalkan)."
        />
      {:else}
        <ul class="border-line divide-line divide-y rounded-lg border bg-white">
          {#each report.productRecap as row (row.productId)}
            <li class="flex items-center justify-between gap-3 px-4 py-3">
              <div class="min-w-0">
                <p class="text-ink truncate text-sm font-medium">{row.productName}</p>
                <p class="text-muted text-xs tabular-nums">
                  Terjual: {formatQty(row.qtyTotalMilli)}
                  {row.unit}
                </p>
              </div>
              <span class="text-ink shrink-0 text-sm font-semibold tabular-nums">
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

      <div class="border-line flex flex-col gap-1 rounded-lg border bg-white p-3 text-sm">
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

      <div class="border-line rounded-lg border bg-white">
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

      <div class="border-line flex flex-col gap-1.5 rounded-lg border bg-white p-3 text-sm">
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
        <div class="border-danger/30 bg-danger/10 text-danger rounded-lg border p-3 text-sm">
          <p class="font-semibold">Transaksi dibatalkan (void)</p>
          <p>Alasan: {selectedTrx.voidReason}</p>
        </div>
      {/if}
    </div>
  {/if}
</BottomSheet>
