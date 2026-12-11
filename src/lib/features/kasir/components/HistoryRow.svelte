<script lang="ts">
  import Badge from '$shared/ui/Badge.svelte';
  import { formatTimeWib } from '$shared/utils/date';
  import { formatRupiah } from '$shared/utils/money';
  import type { TransactionRecord } from '../types';

  interface Props {
    transaction: TransactionRecord;
    onselect: (trx: TransactionRecord) => void;
  }

  let { transaction, onselect }: Props = $props();

  const isVoided = $derived(transaction.status === 'voided');
  const methodLabel = $derived(transaction.paymentMethod === 'cash' ? 'Tunai' : 'Non tunai');
</script>

<li>
  <button
    type="button"
    class="border-line hover:bg-brand-soft/40 active:bg-brand-soft/60 flex w-full flex-col gap-1.5 rounded-lg border bg-white p-3 text-left transition-colors {isVoided
      ? 'opacity-75'
      : ''}"
    onclick={() => onselect(transaction)}
  >
    <div class="flex items-center justify-between gap-2">
      <p class="text-muted min-w-0 truncate text-sm">
        <span class="text-ink font-semibold">#{transaction.trxNo}</span>
        <span> · {formatTimeWib(transaction.createdAt)} · {transaction.cashierName}</span>
      </p>
      <Badge tone={isVoided ? 'danger' : 'brand'}>
        {isVoided ? 'Dibatalkan' : 'Selesai'}
      </Badge>
    </div>

    <div class="flex items-center justify-between gap-2">
      <span class="text-muted text-sm">{transaction.items.length} barang · {methodLabel}</span>
      <span
        class="text-base font-bold tabular-nums {isVoided ? 'text-muted line-through' : 'text-ink'}"
      >
        {formatRupiah(transaction.total)}
      </span>
    </div>

    {#if isVoided && transaction.voidReason}
      <p class="text-danger truncate text-xs">Alasan: {transaction.voidReason}</p>
    {/if}
  </button>
</li>
