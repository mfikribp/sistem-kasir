<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { createProduk, uploadProdukImage } from '$lib/features/produk/api';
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
    onProgress: UploadProgressFn
  ) {
    const id = await createProduk(payload);
    if (imageAction.type === 'replace') {
      try {
        await uploadProdukImage(
          id,
          imageAction.compressed,
          { thumbPath: null, imagePath: null },
          onProgress
        );
      } catch {
        showToast('Barang disimpan, tetapi foto gagal diunggah. Coba unggah lagi.', 'error');
        await goto(resolve('/produk/[id]', { id }));
        return;
      }
    }
    showToast('Barang disimpan. Tekan Ubah stok untuk isi stok awal.', 'success');
    await goto(resolve('/produk/[id]', { id }));
  }
</script>

<svelte:head>
  <title>Tambah barang · Kasir Toko</title>
</svelte:head>

<div class="border-line flex items-center gap-2 border-b bg-white px-4 py-2">
  <a
    href={resolve('/produk')}
    class="text-brand inline-flex min-h-11 min-w-11 items-center rounded-lg px-2 text-sm font-medium"
  >
    ← Kembali
  </a>
  <h1 class="text-ink text-base font-semibold">Tambah barang</h1>
</div>

<div class="px-4 py-4">
  <ProductForm initialValues={emptyFormValues()} onsubmit={handleSubmit} />
</div>
