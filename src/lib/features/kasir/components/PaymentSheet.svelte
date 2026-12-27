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
    submitting?: boolean;
    error?: string;
    onconfirm?: (payload: PaymentConfirmPayload) => void;
    onclearerror?: () => void;
  }

  let {
    open = $bindable(false),
    total,
    submitting = false,
    error = '',
    onconfirm,
    onclearerror
  }: Props = $props();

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

  function selectMethod(next: PaymentMethod) {
    if (submitting) return;
    method = next;
    onclearerror?.();
  }

  function selectQuickCash(amount: number) {
    if (submitting) return;
    receivedText = formatQuickCashInput(amount);
    onclearerror?.();
  }

  function handleConfirm() {
    if (submitting) return;
    const payload = buildPaymentConfirm(total, method, receivedText);
    if (!payload) return;
    onconfirm?.(payload);
  }
</script>

<BottomSheet bind:open title="Pembayaran" dismissible={!submitting}>
  <div class="flex flex-col gap-4">
    <div
      class="bg-brand flex items-center justify-between rounded-2xl px-4 py-3.5 text-white shadow-xs"
    >
      <span class="text-sm font-medium text-white/85">Total belanja</span>
      <span class="text-2xl font-bold tracking-tight tabular-nums">{formatRupiah(total)}</span>
    </div>

    <div class="segment-track grid grid-cols-2 gap-1" role="group" aria-label="Metode pembayaran">
      <button
        type="button"
        aria-pressed={method === 'cash'}
        disabled={submitting}
        class="min-h-11 rounded-[10px] px-3 text-sm font-semibold transition-all disabled:opacity-50 {method ===
        'cash'
          ? 'segment-pill-active'
          : 'text-muted hover:text-ink'}"
        onclick={() => selectMethod('cash')}
      >
        Tunai
      </button>
      <button
        type="button"
        aria-pressed={method === 'non_cash'}
        disabled={submitting}
        class="min-h-11 rounded-[10px] px-3 text-sm font-semibold transition-all disabled:opacity-50 {method ===
        'non_cash'
          ? 'segment-pill-active'
          : 'text-muted hover:text-ink'}"
        onclick={() => selectMethod('non_cash')}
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
            disabled={total <= 0 || submitting}
            class="min-h-11 rounded-xl border px-2 text-sm font-semibold transition-colors disabled:opacity-50 {receivedText !==
              '' && receivedText === exactCashText
              ? 'border-brand bg-brand-soft text-brand-strong'
              : 'border-line text-ink bg-surface hover:bg-paper'}"
            onclick={() => selectQuickCash(total)}
          >
            Uang pas
          </button>
          {#each QUICK_CASH_AMOUNTS as amount (amount)}
            {@const quickText = formatQuickCashInput(amount)}
            <button
              type="button"
              disabled={submitting}
              class="min-h-11 rounded-xl border px-2 text-sm font-semibold tabular-nums transition-colors disabled:opacity-50 {receivedText ===
              quickText
                ? 'border-brand bg-brand-soft text-brand-strong'
                : 'border-line text-ink bg-surface hover:bg-paper'}"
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
        disabled={submitting}
        placeholder="0"
        enterkeyhint="done"
      />

      {#if summary.change !== null}
        <div class="bg-brand-soft flex items-center justify-between rounded-2xl px-4 py-3.5">
          <span class="text-ink text-sm font-semibold">Kembalian</span>
          <span class="text-brand-strong text-xl font-bold tracking-tight tabular-nums">
            {formatRupiah(summary.change)}
          </span>
        </div>
      {/if}
    {:else}
      <p class="card-surface text-muted rounded-2xl px-4 py-3.5 text-sm leading-relaxed">
        Pembayaran non tunai sesuai total belanja, tanpa kembalian.
      </p>
    {/if}

    {#if summary.error === 'EMPTY_CART'}
      <p role="alert" class="text-danger text-sm font-medium">
        {paymentErrorMessage('EMPTY_CART')}
      </p>
    {/if}

    {#if error}
      <div
        role="alert"
        class="bg-danger-soft text-danger rounded-2xl px-3.5 py-3 text-sm font-medium"
      >
        {error}
      </div>
    {/if}
  </div>

  <div class="border-line bg-paper sticky bottom-0 -mx-4 mt-4 border-t px-4 pt-3 pb-1">
    <Button fullWidth loading={submitting} disabled={!summary.canSubmit} onclick={handleConfirm}>
      Selesai
    </Button>
  </div>
</BottomSheet>
