<script lang="ts">
  import { resolve } from '$app/paths';
  import { importProdukBatch } from '$lib/features/produk/api';
  import {
    IMPORT_BATCH_SIZE,
    IMPORT_TEMPLATE_CSV,
    chunkImportRows,
    parseAndValidateImportCsv,
    type ImportRowError,
    type ParseImportCsvResult
  } from '$lib/features/produk/import';
  import Button from '$shared/ui/Button.svelte';
  import { showToast } from '$shared/ui/toast.svelte';
  import { getErrorMessage, MSG_UNKNOWN } from '$shared/utils/errors';
  import { formatRupiah } from '$shared/utils/money';
  import { formatQty } from '$shared/utils/qty';

  let fileInput = $state<HTMLInputElement | null>(null);
  let fileName = $state('');
  let parsed = $state<ParseImportCsvResult | null>(null);
  let importing = $state(false);
  let progressText = $state('');
  let insertedTotal = $state<number | null>(null);
  let serverErrors = $state<ImportRowError[]>([]);
  let importError = $state('');

  const allErrors = $derived(parsed ? [...parsed.errors, ...serverErrors] : serverErrors);
  const canImport = $derived(
    Boolean(parsed && parsed.errors.length === 0 && parsed.validRows.length > 0 && !importing)
  );
  const previewRows = $derived(parsed ? parsed.validRows.slice(0, 10) : []);

  function downloadTemplate() {
    const blob = new Blob([IMPORT_TEMPLATE_CSV], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'template-impor-barang.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleFileChange(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    fileName = file.name;
    insertedTotal = null;
    serverErrors = [];
    importError = '';

    if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) {
      parsed = {
        validRows: [],
        errors: [
          {
            lineNumber: 1,
            code: 'XLSX_UNSUPPORTED',
            message: 'File Excel belum bisa dibaca langsung. Ekspor ke format CSV terlebih dahulu.'
          }
        ],
        totalDataRows: 0
      };
      return;
    }

    const text = await file.text();
    parsed = parseAndValidateImportCsv(text);
  }

  async function runImport() {
    if (!parsed || !canImport) return;
    importing = true;
    importError = '';
    serverErrors = [];
    insertedTotal = null;

    const batches = chunkImportRows(parsed.validRows, IMPORT_BATCH_SIZE);
    let totalInserted = 0;

    try {
      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i]!;
        progressText = `Mengirim batch ${i + 1} dari ${batches.length} (${batch.length} baris)...`;
        const res = await importProdukBatch(batch);
        if (res.errors.length > 0) {
          serverErrors = res.errors;
          insertedTotal = totalInserted;
          showToast('Impor terhenti karena ada data yang ditolak server.', 'error');
          return;
        }
        totalInserted += res.inserted;
      }

      insertedTotal = totalInserted;
      showToast(`${totalInserted} barang berhasil diimpor`, 'success');
    } catch (err) {
      insertedTotal = totalInserted;
      importError = getErrorMessage(
        err,
        err instanceof Error && err.message ? err.message : MSG_UNKNOWN
      );
    } finally {
      importing = false;
      progressText = '';
    }
  }
</script>

<svelte:head>
  <title>Impor CSV · Kasir Toko</title>
</svelte:head>

<div class="pointer-events-none sticky top-0 z-10 px-3.5 pt-2.5 pb-1.5">
  <div class="glass-bar pointer-events-auto flex items-center gap-2 rounded-full px-2 py-1">
    <a
      href={resolve('/produk')}
      class="text-brand-strong hover:bg-brand-soft/60 inline-flex min-h-11 min-w-11 items-center rounded-full px-2.5 text-sm font-semibold transition-colors"
    >
      ← Kembali
    </a>
    <h1 class="text-ink truncate text-base font-bold tracking-tight">Impor barang (CSV)</h1>
  </div>
</div>

<div class="flex flex-col gap-4 p-4">
  <div class="border-line flex flex-col gap-2 rounded-lg border bg-white p-4 text-sm">
    <p class="text-ink font-semibold">Panduan singkat</p>
    <ul class="text-muted list-disc space-y-1 pl-5">
      <li>
        Kolom wajib: <code>nama</code>, <code>satuan</code> (<code>pcs</code> / <code>meter</code>),
        <code>harga</code> (rupiah bulat tanpa titik).
      </li>
      <li>
        Kolom opsional: <code>sku</code> (unik), <code>stok</code> (angka, meter boleh koma seperti
        <code>0,4</code>).
      </li>
      <li>
        Punya file Excel (<code>.xlsx</code>)? Di Excel/Google Sheets, pilih
        <strong>Save As / Ekspor ke CSV (UTF-8)</strong> lalu unggah file CSV tersebut di sini.
      </li>
      <li>
        Impor hanya menambah barang baru dan dikirim per batch maksimal {IMPORT_BATCH_SIZE} baris.
      </li>
    </ul>
    <div class="pt-1">
      <Button variant="secondary" onclick={downloadTemplate}>Unduh template CSV</Button>
    </div>
  </div>

  <div class="border-line flex flex-col gap-3 rounded-lg border bg-white p-4">
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <p class="text-ink text-sm font-semibold">Pilih file CSV</p>
        <p class="text-muted truncate text-xs">{fileName || 'Belum ada file dipilih'}</p>
      </div>
      <Button variant="secondary" disabled={importing} onclick={() => fileInput?.click()}>
        Pilih CSV
      </Button>
    </div>
    <input
      bind:this={fileInput}
      type="file"
      accept=".csv,text/csv"
      class="sr-only"
      aria-hidden="true"
      tabindex="-1"
      onchange={handleFileChange}
    />
  </div>

  {#if parsed}
    <div class="border-line flex flex-col gap-2 rounded-lg border bg-white p-4 text-sm">
      <p class="text-ink font-semibold">Hasil pemeriksaan file</p>
      <div class="flex flex-wrap gap-3 text-sm tabular-nums">
        <span>Total baris data: <strong>{parsed.totalDataRows}</strong></span>
        <span class="text-brand">Valid: <strong>{parsed.validRows.length}</strong></span>
        <span class={allErrors.length > 0 ? 'text-danger' : 'text-muted'}>
          Error: <strong>{allErrors.length}</strong>
        </span>
      </div>
    </div>

    {#if allErrors.length > 0}
      <div class="border-danger/30 bg-danger/5 flex flex-col gap-2 rounded-lg border p-4">
        <p class="text-danger text-sm font-semibold">Perbaiki baris berikut lalu unggah ulang:</p>
        <ul class="max-h-60 space-y-1 overflow-y-auto text-sm">
          {#each allErrors as err, idx (`${err.lineNumber}-${err.code}-${idx}`)}
            <li class="text-danger">
              <strong>Baris {err.lineNumber}:</strong>
              {err.message}
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if previewRows.length > 0}
      <div class="border-line flex flex-col gap-2 rounded-lg border bg-white p-4">
        <p class="text-ink text-sm font-semibold">
          Pratinjau ({previewRows.length} dari {parsed.validRows.length} baris valid)
        </p>
        <ul class="divide-line divide-y text-sm">
          {#each previewRows as row (row.lineNumber)}
            <li class="flex items-start justify-between gap-3 py-2">
              <div class="min-w-0">
                <p class="text-ink truncate font-medium">{row.payload.name}</p>
                <p class="text-muted text-xs">
                  Baris {row.lineNumber}
                  {#if row.payload.sku}· SKU {row.payload.sku}{/if}
                  · {row.payload.unit}
                </p>
              </div>
              <div class="shrink-0 text-right tabular-nums">
                <p class="text-ink font-semibold">{formatRupiah(row.payload.price)}</p>
                <p class="text-muted text-xs">Stok {formatQty(row.stockMilli)}</p>
              </div>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if progressText}
      <p class="text-muted text-sm" aria-live="polite">{progressText}</p>
    {/if}

    {#if importError}
      <div
        role="alert"
        class="border-danger/30 bg-danger/10 text-danger rounded-lg border px-3 py-2.5 text-sm"
      >
        {importError}
      </div>
    {/if}

    {#if insertedTotal !== null}
      <div
        class="border-brand/30 bg-brand-soft text-ink rounded-lg border px-4 py-3 text-sm"
        aria-live="polite"
      >
        Berhasil menyimpan <strong>{insertedTotal}</strong> barang baru.
      </div>
    {/if}

    <Button fullWidth loading={importing} disabled={!canImport} onclick={runImport}>
      Impor {parsed.validRows.length} barang
    </Button>
  {/if}
</div>
