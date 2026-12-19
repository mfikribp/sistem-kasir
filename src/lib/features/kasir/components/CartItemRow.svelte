<script lang="ts">
  import Button from '$shared/ui/Button.svelte';
  import InputAngka from '$shared/ui/InputAngka.svelte';
  import { formatRupiah } from '$shared/utils/money';
  import { formatQty } from '$shared/utils/qty';
  import { tick } from 'svelte';
  import type { CartItem } from '../stores/cart';
  import { itemSubtotal } from '../stores/cart';

  interface Props {
    item: CartItem;
    onqty: (productId: string, qtyText: string) => void;
    onremove: (productId: string) => void;
  }

  let { item, onqty, onremove }: Props = $props();

  // Teks yang diketik. Ikut berubah bila jumlah di keranjang berubah.
  let text = $derived(formatQty(item.qtyMilli));

  const wholeStep = 1000;
  const canDecrement = $derived(!item.allowDecimal && item.qtyMilli > wholeStep);
  const canIncrement = $derived(!item.allowDecimal && item.qtyMilli + wholeStep <= item.stockMilli);

  function stepQty(deltaMilli: number) {
    const nextMilli = item.qtyMilli + deltaMilli;
    if (nextMilli <= 0) return;
    onqty(item.productId, formatQty(nextMilli));
  }

  // Dikomit saat kolom ditinggalkan atau Enter. Sesudahnya tampilkan nilai resmi di keranjang:
  // bila ditolak, otomatis kembali ke jumlah lama (pesan error tampil sebagai toast oleh pemanggil).
  async function commit() {
    if (text === formatQty(item.qtyMilli)) return;
    onqty(item.productId, text);
    await tick();
    text = formatQty(item.qtyMilli);
  }
</script>

<li class="flex flex-col gap-2.5 py-3">
  <div class="flex items-start justify-between gap-3">
    <div class="min-w-0">
      <p class="text-ink line-clamp-2 text-sm leading-5 font-semibold">{item.name}</p>
      <p class="text-muted text-xs tabular-nums">{formatRupiah(item.price)} / {item.unit}</p>
    </div>
    <p class="text-ink shrink-0 text-base font-bold tabular-nums">
      {formatRupiah(itemSubtotal(item))}
    </p>
  </div>

  <div class="flex items-end gap-2">
    {#if !item.allowDecimal}
      <button
        type="button"
        disabled={!canDecrement}
        aria-label={`Kurangi ${item.name}`}
        onclick={() => stepQty(-wholeStep)}
        class="border-line text-ink hover:bg-brand-soft/40 flex h-12 w-11 shrink-0 items-center justify-center rounded-xl border bg-white text-lg font-semibold transition-colors active:scale-[0.96] disabled:opacity-40"
      >
        −
      </button>
    {/if}
    <div class="min-w-0 flex-1">
      <InputAngka
        label="Jumlah"
        aria-label={`Jumlah ${item.name}`}
        mode="qty"
        allowDecimal={item.allowDecimal}
        suffix={item.unit}
        bind:value={text}
        enterkeyhint="done"
        onfocusout={commit}
        onkeydown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
    </div>
    {#if !item.allowDecimal}
      <button
        type="button"
        disabled={!canIncrement}
        aria-label={`Tambah ${item.name}`}
        onclick={() => stepQty(wholeStep)}
        class="border-line text-ink hover:bg-brand-soft/40 flex h-12 w-11 shrink-0 items-center justify-center rounded-xl border bg-white text-lg font-semibold transition-colors active:scale-[0.96] disabled:opacity-40"
      >
        +
      </button>
    {/if}
    <Button
      variant="secondary"
      aria-label={`Hapus ${item.name}`}
      onclick={() => onremove(item.productId)}
    >
      Hapus
    </Button>
  </div>
</li>
