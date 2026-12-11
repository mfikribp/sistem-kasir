<script lang="ts">
  import BottomSheet from '$shared/ui/BottomSheet.svelte';
  import Button from '$shared/ui/Button.svelte';
  import InputAngka from '$shared/ui/InputAngka.svelte';
  import { formatRupiah } from '$shared/utils/money';
  import type { PaymentConfirmPayload, PaymentMethod } from '../payment';
  import {
    buildPaymentConfirm,
    evaluatePayment,
    formatQuickCashInput,
    paymentErrorMessage,
    QUICK_CASH_AMOUNTS
  } from '../payment';

  interface Props {
    open?: boolean;
    total: number;
    onconfirm?: (payload: PaymentConfirmPayload) => void;
  }

  let { open = $bindable(false), total, onconfirm }: Props = $props();

  let method = $state<PaymentMethod>('cash');
  let receivedText = $state('');

  // Reset pilihan dan input tiap kali panel pembayaran dibuka ulang.
  $effect(() => {
    if (open) {
      method = 'cash';
      receivedText = '';
    }
  });

  const summary = $derived(evaluatePayment(total, method, receivedText));
  const amountError = $derived(
    summary.error === 'AMOUNT_TOO_LOW'
      ? paymentErrorMessage('AMOUNT_TOO_LOW', summary.shortfall)
      : ''
  );
  const exactCashText = $derived(formatQuickCashInput(total));

  function selectQuickCash(amount: number) {
    receivedText = formatQuickCashInput(amount);
  }

  function handleConfirm() {
    const payload = buildPaymentConfirm(total, method, receivedText);
    if (!payload) return;
    onconfirm?.(payload);
  }
</script>

<BottomSheet bind:open title="Pembayaran">
  <div class="flex flex-col gap-4">
    <div class="border-line flex items-center justify-between rounded-lg border bg-white px-4 py-3">
      <span class="text-muted text-sm font-medium">Total belanja</span>
      <span class="text-ink text-xl font-bold tabular-nums">{formatRupiah(total)}</span>
    </div>

    <div class="grid grid-cols-2 gap-2" role="group" aria-label="Metode pembayaran">
      <button
        type="button"
        aria-pressed={method === 'cash'}
        class="min-h-12 rounded-lg border px-3 text-base font-medium transition-colors {method ===
        'cash'
          ? 'border-brand bg-brand-soft text-brand'
          : 'border-line text-ink bg-white'}"
        onclick={() => (method = 'cash')}
      >
        Tunai
      </button>
      <button
        type="button"
        aria-pressed={method === 'non_cash'}
        class="min-h-12 rounded-lg border px-3 text-base font-medium transition-colors {method ===
        'non_cash'
          ? 'border-brand bg-brand-soft text-brand'
          : 'border-line text-ink bg-white'}"
        onclick={() => (method = 'non_cash')}
      >
        Non tunai
      </button>
    </div>

    {#if method === 'cash'}
      <div class="flex flex-col gap-2">
        <p class="text-muted text-xs font-medium">Nominal cepat</p>
        <div class="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={total <= 0}
            class="min-h-11 rounded-lg border px-2 text-sm font-medium transition-colors disabled:opacity-50 {receivedText !==
              '' && receivedText === exactCashText
              ? 'border-brand bg-brand-soft text-brand'
              : 'border-line text-ink bg-white'}"
            onclick={() => selectQuickCash(total)}
          >
            Uang pas
          </button>
          {#each QUICK_CASH_AMOUNTS as amount (amount)}
            {@const quickText = formatQuickCashInput(amount)}
            <button
              type="button"
              class="min-h-11 rounded-lg border px-2 text-sm font-medium tabular-nums transition-colors {receivedText ===
              quickText
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-line text-ink bg-white'}"
              onclick={() => selectQuickCash(amount)}
            >
              {formatRupiah(amount)}
            </button>
          {/each}
        </div>
      </div>

      <InputAngka
        label="Uang diterima"
        mode="rupiah"
        bind:value={receivedText}
        error={amountError}
        placeholder="0"
        enterkeyhint="done"
      />

      {#if summary.change !== null}
        <div
          class="border-brand/30 bg-brand-soft flex items-center justify-between rounded-lg border px-4 py-3"
        >
          <span class="text-ink text-sm font-medium">Kembalian</span>
          <span class="text-brand text-lg font-bold tabular-nums">
            {formatRupiah(summary.change)}
          </span>
        </div>
      {/if}
    {:else}
      <p class="border-line text-muted rounded-lg border bg-white px-4 py-3 text-sm">
        Pembayaran non tunai sesuai total belanja, tanpa kembalian.
      </p>
    {/if}

    {#if summary.error === 'EMPTY_CART'}
      <p role="alert" class="text-danger text-sm font-medium">
        {paymentErrorMessage('EMPTY_CART')}
      </p>
    {/if}
  </div>

  <div class="border-line bg-paper sticky bottom-0 -mx-4 mt-4 border-t px-4 pt-3 pb-1">
    <Button fullWidth disabled={!summary.canSubmit} onclick={handleConfirm}>Selesai</Button>
  </div>
</BottomSheet>
