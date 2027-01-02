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
  import PageHeader from '$shared/ui/PageHeader.svelte';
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

<PageHeader title="Tambah barang" backHref={resolve('/produk')} />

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
