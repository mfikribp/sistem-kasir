<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { adjustStock, createProduk, uploadProdukImage } from '$lib/features/produk/api';
  import ProductForm, {
    type UploadProgressFn
  } from '$lib/features/produk/components/ProductForm.svelte';
  import { emptyFormValues } from '$lib/features/produk/form';
  import type { ProdukImageAction } from '$lib/features/produk/image';
  import type { ProdukPayload } from '$lib/features/produk/types';
  import { showToast } from '$shared/ui/toast.svelte';

  async function handleSubmit(
    payload: ProdukPayload,
    imageAction: ProdukImageAction,
    onProgress: UploadProgressFn,
    initialStockMilli: number
  ) {
    const id = await createProduk(payload);
    let stockFailed = false;
    let imageFailed = false;

    if (initialStockMilli > 0) {
      try {
        await adjustStock({
          productId: id,
          deltaMilli: initialStockMilli,
          reason: 'initial_import',
          note: 'Stok awal'
        });
      } catch {
        stockFailed = true;
      }
    }

    if (imageAction.type === 'replace') {
      try {
        await uploadProdukImage(
          id,
          imageAction.compressed,
          { thumbPath: null, imagePath: null },
          onProgress
        );
      } catch {
        imageFailed = true;
      }
    }

    if (stockFailed && imageFailed) {
      showToast(
        'Barang disimpan, tetapi stok awal dan foto gagal disimpan. Lengkapi di halaman ini.',
        'error'
      );
      await goto(resolve('/produk/[id]', { id }));
      return;
    }
    if (stockFailed) {
      showToast('Barang disimpan, tetapi stok awal gagal diisi. Coba tekan Ubah stok.', 'error');
      await goto(resolve('/produk/[id]', { id }));
      return;
    }
    if (imageFailed) {
      showToast('Barang disimpan, tetapi foto gagal diunggah. Coba unggah lagi.', 'error');
      await goto(resolve('/produk/[id]', { id }));
      return;
    }

    showToast(
      initialStockMilli > 0 ? 'Barang dan stok awal tersimpan' : 'Barang disimpan',
      'success'
    );
    await goto(resolve('/produk'));
  }
</script>

<svelte:head>
  <title>Tambah barang · Kasir Toko</title>
</svelte:head>

<div class="pointer-events-none sticky top-0 z-10 px-3.5 pt-2.5 pb-1.5">
  <div class="glass-bar pointer-events-auto flex items-center gap-2 rounded-full px-2 py-1">
    <a
      href={resolve('/produk')}
      class="text-brand-strong hover:bg-brand-soft/60 inline-flex min-h-11 min-w-11 items-center gap-1 rounded-full px-2.5 text-sm font-semibold transition-colors"
    >
      <svg
        class="size-4.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M15 18l-6-6 6-6" />
      </svg>
      <span>Kembali</span>
    </a>
    <h1 class="text-ink text-base font-bold tracking-tight">Tambah barang</h1>
  </div>
</div>

<div class="p-3.5">
  <div class="card-surface rounded-2xl p-4">
    <ProductForm
      initialValues={emptyFormValues()}
      showInitialStock={true}
      submitLabel="Simpan barang"
      onsubmit={handleSubmit}
    />
  </div>
</div>
