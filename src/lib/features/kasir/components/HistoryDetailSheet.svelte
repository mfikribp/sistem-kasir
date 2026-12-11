<script lang="ts">
  import Badge from '$shared/ui/Badge.svelte';
  import BottomSheet from '$shared/ui/BottomSheet.svelte';
  import Button from '$shared/ui/Button.svelte';
  import Input from '$shared/ui/Input.svelte';
  import { formatDateTimeId } from '$shared/utils/date';
  import { formatRupiah } from '$shared/utils/money';
  import { formatQty } from '$shared/utils/qty';
  import { validateVoidReason } from '../history';
  import type { TransactionRecord } from '../types';

  interface Props {
    open?: boolean;
    transaction: TransactionRecord | null;
    onvoid: (transactionId: string, reason: string) => Promise<void>;
  }

  let { open = $bindable(false), transaction, onvoid }: Props = $props();

  let confirming = $state(false);
  let reason = $state('');
  let reasonError = $state('');
  let submitError = $state('');
  let submitting = $state(false);

  // Reset form void setiap kali panel dibuka atau transaksi berganti.
  $effect(() => {
    const trxId = transaction?.id;
    if (open && trxId) {
      confirming = false;
      reason = '';
      reasonError = '';
      submitError = '';
      submitting = false;
    }
  });

  const isVoided = $derived(transaction?.status === 'voided');

  function cancelVoid() {
    confirming = false;
    reason = '';
    reasonError = '';
    submitError = '';
  }

  async function submitVoid() {
    if (!transaction || submitting) return;
    const checked = validateVoidReason(reason);
    if (!checked.ok) {
      reasonError = checked.error;
      return;
    }
    reasonError = '';
    submitError = '';
    submitting = true;
    try {
      await onvoid(transaction.id, checked.reason);
      confirming = false;
    } catch (err) {
      submitError =
        err instanceof Error && err.message ? err.message : 'Gagal membatalkan transaksi';
    } finally {
      submitting = false;
    }
  }
</script>

<BottomSheet bind:open title={transaction ? `Transaksi #${transaction.trxNo}` : 'Detail transaksi'}>
  {#if transaction}
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between gap-2">
        <Badge tone={isVoided ? 'danger' : 'brand'}>
          {isVoided ? 'Dibatalkan' : 'Selesai'}
        </Badge>
        <span class="text-muted text-sm">{formatDateTimeId(transaction.createdAt)}</span>
      </div>

      <div class="border-line flex flex-col gap-1 rounded-lg border bg-white p-3 text-sm">
        <div class="flex justify-between gap-2">
          <span class="text-muted">Kasir</span>
          <span class="text-ink font-medium">{transaction.cashierName}</span>
        </div>
        <div class="flex justify-between gap-2">
          <span class="text-muted">Pembayaran</span>
          <span class="text-ink font-medium">
            {transaction.paymentMethod === 'cash' ? 'Tunai' : 'Non tunai'}
          </span>
        </div>
      </div>

      <div class="border-line rounded-lg border bg-white">
        <ul class="divide-line divide-y">
          {#each transaction.items as item (item.id)}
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
            {formatRupiah(transaction.total)}
          </span>
        </div>
        {#if transaction.paymentMethod === 'cash' && transaction.amountReceived !== null}
          <div class="text-muted flex justify-between gap-2">
            <span>Uang diterima</span>
            <span class="tabular-nums">{formatRupiah(transaction.amountReceived)}</span>
          </div>
          <div class="text-muted flex justify-between gap-2">
            <span>Kembalian</span>
            <span class="tabular-nums">{formatRupiah(transaction.changeAmount ?? 0)}</span>
          </div>
        {/if}
      </div>

      {#if isVoided}
        <div
          class="border-danger/30 bg-danger/10 text-danger flex flex-col gap-1 rounded-lg border p-3 text-sm"
        >
          <p class="font-semibold">Transaksi ini sudah dibatalkan (void)</p>
          {#if transaction.voidedAt}
            <p>Waktu: {formatDateTimeId(transaction.voidedAt)}</p>
          {/if}
          {#if transaction.voidedByName}
            <p>Oleh: {transaction.voidedByName}</p>
          {/if}
          <p>Alasan: {transaction.voidReason ?? '-'}</p>
        </div>
      {:else if !confirming}
        <Button variant="danger" fullWidth onclick={() => (confirming = true)}>
          Batalkan transaksi (Void)
        </Button>
      {:else}
        <div class="border-danger/30 flex flex-col gap-3 rounded-lg border bg-white p-3">
          <p class="text-ink text-sm font-medium">
            Konfirmasi void: stok barang pada transaksi ini akan dikembalikan.
          </p>
          <Input
            label="Alasan pembatalan"
            bind:value={reason}
            error={reasonError}
            placeholder="Contoh: salah pilih barang"
            disabled={submitting}
            oninput={() => {
              if (reasonError) reasonError = '';
            }}
          />
          {#if submitError}
            <p role="alert" class="text-danger text-sm">{submitError}</p>
          {/if}
          <div class="grid grid-cols-2 gap-2">
            <Button variant="secondary" disabled={submitting} onclick={cancelVoid}>Batal</Button>
            <Button
              variant="danger"
              loading={submitting}
              disabled={reason.trim() === ''}
              onclick={submitVoid}
            >
              Ya, void
            </Button>
          </div>
        </div>
      {/if}
    </div>
  {/if}
</BottomSheet>
