<script lang="ts">
  import Button from '$shared/ui/Button.svelte';
  import {
    compressProductImages,
    formatKb,
    type CompressedProductImages,
    type ProdukImageAction
  } from '../image';

  interface Props {
    initialUrl?: string | null;
    disabled?: boolean;
    uploadProgress?: number | null;
    uploadLabel?: string;
    onchange?: (action: ProdukImageAction) => void;
  }

  let {
    initialUrl = null,
    disabled = false,
    uploadProgress = null,
    uploadLabel = '',
    onchange
  }: Props = $props();

  let cameraInput = $state<HTMLInputElement | null>(null);
  let galleryInput = $state<HTMLInputElement | null>(null);
  let previewUrl = $state<string | null>(null);
  let removed = $state(false);
  let compressed = $state<CompressedProductImages | null>(null);
  let processing = $state(false);
  let progress = $state(0);
  let progressText = $state('');
  let imageError = $state('');

  const displayedUrl = $derived(removed ? null : (previewUrl ?? initialUrl));
  const activeProgress = $derived(
    uploadProgress !== null ? uploadProgress : processing ? progress : null
  );
  const activeLabel = $derived(
    uploadProgress !== null ? uploadLabel : processing ? progressText : ''
  );

  // Cabut object URL pratinjau lokal saat diganti atau komponen dilepas.
  $effect(() => {
    const url = previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  });

  async function handleFileChange(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    imageError = '';
    processing = true;
    progress = 5;
    progressText = 'Menyiapkan gambar...';

    try {
      const result = await compressProductImages(file, (pct, label) => {
        progress = pct;
        progressText = label;
      });
      compressed = result;
      removed = false;
      previewUrl = URL.createObjectURL(result.medium.blob);
      onchange?.({ type: 'replace', compressed: result });
    } catch (err) {
      imageError = err instanceof Error && err.message ? err.message : 'Gagal memproses gambar.';
    } finally {
      processing = false;
    }
  }

  function handleRemove() {
    if (disabled || processing) return;
    imageError = '';
    compressed = null;
    previewUrl = null;
    if (initialUrl) {
      removed = true;
      onchange?.({ type: 'remove' });
    } else {
      removed = false;
      onchange?.({ type: 'none' });
    }
  }
</script>

<div class="flex flex-col gap-2">
  <span class="text-ink text-sm font-medium">Foto barang (opsional)</span>

  <div class="border-line flex items-center gap-3 rounded-lg border bg-white p-3">
    <div
      class="border-line bg-paper flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border"
    >
      {#if displayedUrl}
        <img src={displayedUrl} alt="Pratinjau barang" class="h-full w-full object-cover" />
      {:else}
        <span class="text-muted text-xs">Tanpa foto</span>
      {/if}
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-2">
      <div class="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={disabled || processing}
          onclick={() => cameraInput?.click()}
        >
          Kamera
        </Button>
        <Button
          variant="secondary"
          disabled={disabled || processing}
          onclick={() => galleryInput?.click()}
        >
          Galeri
        </Button>
        {#if displayedUrl}
          <Button variant="danger" disabled={disabled || processing} onclick={handleRemove}>
            Hapus
          </Button>
        {/if}
      </div>

      {#if compressed}
        <p class="text-muted text-xs tabular-nums">
          Thumbnail {formatKb(compressed.thumb.blob.size)} · Sedang {formatKb(
            compressed.medium.blob.size
          )}
        </p>
      {:else}
        <p class="text-muted text-xs">Otomatis dikompres ke WebP (±200 px &amp; ±800 px).</p>
      {/if}
    </div>
  </div>

  {#if activeProgress !== null}
    <div class="flex flex-col gap-1" aria-live="polite">
      <div class="flex items-center justify-between text-xs">
        <span class="text-muted">{activeLabel}</span>
        <span class="text-ink font-medium tabular-nums">{activeProgress}%</span>
      </div>
      <div class="bg-line h-2 w-full overflow-hidden rounded-full">
        <div
          class="bg-brand h-full transition-all duration-150"
          style="width: {Math.min(100, Math.max(0, activeProgress))}%"
        ></div>
      </div>
    </div>
  {/if}

  {#if imageError}
    <p role="alert" class="text-danger text-sm">{imageError}</p>
  {/if}

  <input
    bind:this={cameraInput}
    type="file"
    accept="image/*"
    capture="environment"
    class="sr-only"
    aria-hidden="true"
    tabindex="-1"
    onchange={handleFileChange}
  />
  <input
    bind:this={galleryInput}
    type="file"
    accept="image/jpeg,image/png,image/webp,image/*"
    class="sr-only"
    aria-hidden="true"
    tabindex="-1"
    onchange={handleFileChange}
  />
</div>
