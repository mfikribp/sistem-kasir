<script lang="ts">
  import BottomSheet from '$shared/ui/BottomSheet.svelte';
  import Button from '$shared/ui/Button.svelte';
  import { formatDateTimeId } from '$shared/utils/date';
  import { formatRupiah } from '$shared/utils/money';
  import type { CheckoutReceipt } from '../checkout';

  interface Props {
    open?: boolean;
    receipt: CheckoutReceipt | null;
  }

  let { open = $bindable(false), receipt }: Props = $props();
</script>

<BottomSheet bind:open title="Transaksi selesai">
  {#if receipt}
    <div class="flex flex-col gap-4">
      <div
        class="bg-brand-soft flex flex-col items-center gap-1.5 rounded-2xl px-4 py-6 text-center"
      >
        <span
          class="bg-brand mb-1 flex size-12 items-center justify-center rounded-full text-white shadow-xs"
          aria-hidden="true"
        >
          <svg
            class="size-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M5 13l4 4L19 7" />
          </svg>
        </span>
        <p class="text-brand text-sm font-semibold">Pembayaran berhasil</p>
        <p class="text-ink text-2xl font-bold tracking-tight tabular-nums">
          Transaksi #{receipt.trxNo}
        </p>
        <p class="text-muted text-xs">{formatDateTimeId(receipt.createdAt)}</p>
      </div>

      <div class="card-surface flex flex-col gap-2.5 rounded-2xl p-4 text-sm">
        <div class="flex items-center justify-between gap-2">
          <span class="text-muted">Metode bayar</span>
          <span class="text-ink font-medium">
            {receipt.paymentMethod === 'cash' ? 'Tunai' : 'Non tunai'}
          </span>
        </div>

        <div class="flex items-center justify-between gap-2">
          <span class="text-muted">Total belanja</span>
          <span class="text-ink text-base font-bold tabular-nums">
            {formatRupiah(receipt.total)}
          </span>
        </div>

        {#if receipt.paymentMethod === 'cash' && receipt.amountReceived !== null}
          <div class="flex items-center justify-between gap-2">
            <span class="text-muted">Uang diterima</span>
            <span class="text-ink tabular-nums">{formatRupiah(receipt.amountReceived)}</span>
          </div>
          <div class="border-line flex items-center justify-between gap-2 border-t pt-2">
            <span class="text-ink font-semibold">Kembalian</span>
            <span class="text-brand text-xl font-bold tabular-nums">
              {formatRupiah(receipt.changeAmount ?? 0)}
            </span>
          </div>
        {/if}
      </div>

      <Button fullWidth onclick={() => (open = false)}>Transaksi baru</Button>
    </div>
  {/if}
</BottomSheet>
