<script lang="ts">
  const mode = import.meta.env.MODE;
</script>

<svelte:head>
  <title>Kasir Toko</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-between px-6 pt-16 pb-10">
  <div>
    <h1 class="text-lg font-semibold">Kasir Toko</h1>

    <p class="text-muted mt-12 text-sm">Total belanja</p>
    <p class="text-brand text-6xl font-bold tracking-tight tabular-nums">Rp0</p>

    <p class="mt-6 max-w-[34ch] text-base leading-relaxed">
      Fondasi proyek sudah terpasang dan aplikasi berjalan. Login dan menu menyusul di tugas
      berikutnya.
    </p>
  </div>

  <dl class="border-line grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t pt-4 text-sm">
    <dt class="text-muted">Mode</dt>
    <dd class="text-right tabular-nums">{mode}</dd>
    <dt class="text-muted">Tugas berikutnya</dt>
    <dd class="text-right">T-005 Login</dd>
  </dl>
</main>
