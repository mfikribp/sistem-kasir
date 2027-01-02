<script lang="ts">
  import BottomSheet from '$shared/ui/BottomSheet.svelte';
  import Button from '$shared/ui/Button.svelte';
  import InputAngka from '$shared/ui/InputAngka.svelte';
  import { formatRupiah } from '$shared/utils/money';
  import { untrack } from 'svelte';
  import type { PaymentConfirmPayload, PaymentMethod } from '../payment';
  import {
    addQuickCashInput,
    buildPaymentConfirm,
    evaluatePayment,
    formatQuickCashInput,
    paymentErrorMessage,
    QUICK_CASH_AMOUNTS
  } from '../payment';

  interface Props {
    open?: boolean;
    total: number;
    /** true selama checkout dikirim ke server. */
    submitting?: boolean;
    /** Pesan gagal checkout dari server. */
    error?: string;
    onclearerror?: () => void;
    onconfirm?: (payload: PaymentConfirmPayload) => void | Promise<void>;
  }

  let {
    open = $bindable(false),
    total,
    submitting = false,
    error = '',
    onclearerror,
    onconfirm
  }: Props = $props();

  let method = $state<PaymentMethod>('cash');
  let receivedText = $state('');
  let tapCounts = $state<Record<number, number>>({});
  let wasOpen = false;

  // Reset pilihan dan input saat panel dibuka/ditutup; bersihkan error hanya saat panel ditutup.
  // Error atau submitting yang berubah saat panel tetap terbuka tidak mereset uang diterima.
  $effect(() => {
    const isOpen = open;
    if (isOpen && !wasOpen) {
      method = 'cash';
      receivedText = '';
      tapCounts = {};
    } else if (!isOpen && wasOpen) {
      method = 'cash';
      receivedText = '';
      tapCounts = {};
      untrack(() => onclearerror?.());
    }
    wasOpen = isOpen;
  });

  const summary = $derived(evaluatePayment(total, method, receivedText));
  const amountError = $derived(
    summary.error === 'AMOUNT_TOO_LOW'
      ? paymentErrorMessage('AMOUNT_TOO_LOW', summary.shortfall)
      : ''
  );
  const exactCashText = $derived(formatQuickCashInput(total));
  const hasTapCounts = $derived(Object.values(tapCounts).some((count) => count > 0));

  // Pesan error lama dibersihkan begitu pengguna mengubah metode atau nominal.
  function selectMethod(nextMethod: PaymentMethod) {
    if (method === nextMethod) return;
    method = nextMethod;
    onclearerror?.();
  }

  function selectExactCash() {
    receivedText = formatQuickCashInput(total);
    tapCounts = {};
    onclearerror?.();
  }

  function addQuickCash(amount: number) {
    receivedText = addQuickCashInput(receivedText, amount);
    tapCounts = { ...tapCounts, [amount]: (tapCounts[amount] ?? 0) + 1 };
    onclearerror?.();
  }

  function clearReceived() {
    receivedText = '';
    tapCounts = {};
    onclearerror?.();
  }

  function handleManualInput(next: string) {
    if (next !== receivedText) {
      receivedText = next;
      tapCounts = {};
      onclearerror?.();
    }
  }

  function handleConfirm() {
    if (submitting) return;
    const payload = buildPaymentConfirm(total, method, receivedText);
    if (!payload) return;
    onconfirm?.(payload);
  }
</script>

<BottomSheet bind:open title="Pembayaran">
  <div class="flex flex-col gap-4">
    <div class="card-surface flex items-center justify-between rounded-2xl px-4 py-3.5">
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
        disabled={submitting}
        onclick={() => selectMethod('cash')}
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
        disabled={submitting}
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
            disabled={total <= 0}
            class="min-h-11 rounded-lg border px-2 text-sm font-medium transition-colors disabled:opacity-50 {receivedText !==
              '' &&
            receivedText === exactCashText &&
            !hasTapCounts
              ? 'border-brand bg-brand-soft text-brand'
              : 'border-line text-ink bg-white'}"
            onclick={selectExactCash}
          >
            Uang pas
          </button>
          {#each QUICK_CASH_AMOUNTS as amount (amount)}
            {@const count = tapCounts[amount] ?? 0}
            <button
              type="button"
              class="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg border px-1.5 text-sm font-medium tabular-nums transition-colors {count >
              0
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-line text-ink bg-white'}"
              onclick={() => addQuickCash(amount)}
            >
              <span>{formatRupiah(amount)}</span>
              {#if count >= 2}
                <span class="text-xs font-semibold">{count}×</span>
              {/if}
            </button>
          {/each}
        </div>
      </div>

      <div class="relative">
        <InputAngka
          label="Uang diterima"
          mode="rupiah"
          bind:value={() => receivedText, handleManualInput}
          error={amountError}
          placeholder="0"
          enterkeyhint="done"
          class="pr-12"
        />
        <button
          type="button"
          aria-label="Kosongkan uang diterima"
          disabled={receivedText === ''}
          onclick={clearReceived}
          class="text-muted hover:text-ink absolute top-7 right-0.5 flex min-h-11 min-w-11 items-center justify-center rounded-lg text-base transition-colors disabled:pointer-events-none disabled:opacity-30"
        >
          ✕
        </button>
      </div>

      {#if summary.change !== null}
        <div
          class="border-brand/30 bg-brand-soft flex items-center justify-between rounded-xl border px-4 py-3"
        >
          <span class="text-ink text-sm font-medium">Kembalian</span>
          <span class="text-brand text-lg font-bold tabular-nums">
            {formatRupiah(summary.change)}
          </span>
        </div>
      {/if}
    {:else}
      <p class="card-surface text-muted rounded-2xl px-4 py-3.5 text-sm">
        Pembayaran non tunai sesuai total belanja, tanpa kembalian.
      </p>
    {/if}

    {#if summary.error === 'EMPTY_CART'}
      <p role="alert" class="text-danger text-sm font-medium">
        {paymentErrorMessage('EMPTY_CART')}
      </p>
    {/if}

    {#if error}
      <p
        role="alert"
        class="border-danger/30 bg-danger/10 text-danger rounded-xl border px-3.5 py-3 text-sm font-medium"
      >
        {error}
      </p>
    {/if}
  </div>

  <div class="border-line bg-paper sticky bottom-0 -mx-4 mt-4 border-t px-4 pt-3 pb-1">
    <Button
      fullWidth
      loading={submitting}
      disabled={!summary.canSubmit || submitting}
      onclick={handleConfirm}
    >
      Selesai
    </Button>
  </div>
</BottomSheet>
