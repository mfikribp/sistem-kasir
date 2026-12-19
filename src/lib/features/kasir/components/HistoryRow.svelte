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
    class="card-surface hover:bg-brand-soft/30 active:bg-brand-soft/50 flex w-full flex-col gap-1.5 rounded-2xl p-3.5 text-left transition-[transform,background-color] active:scale-[0.99] motion-reduce:transition-none {isVoided
      ? 'opacity-70'
      : ''}"
    onclick={() => onselect(transaction)}
  >
    <div class="flex items-center justify-between gap-2">
      <p class="text-muted min-w-0 truncate text-xs font-medium">
        <span class="text-ink text-sm font-bold tabular-nums">#{transaction.trxNo}</span>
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
      <p class="text-danger truncate text-xs font-medium">Alasan: {transaction.voidReason}</p>
    {/if}
  </button>
</li>
