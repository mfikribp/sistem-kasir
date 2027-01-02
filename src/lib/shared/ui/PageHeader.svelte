<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    backHref: string;
    /** Isi tambahan di kanan judul (misalnya badge). */
    children?: Snippet;
  }

  let { title, backHref, children }: Props = $props();
</script>

<div class="pointer-events-none sticky top-0 z-10 px-3.5 pt-2.5 pb-1.5">
  <div
    class="glass-bar pointer-events-auto flex items-center gap-1 rounded-[22px] py-1 pr-3 pl-1.5"
  >
    <!-- eslint-disable svelte/no-navigation-without-resolve -- href sudah di-resolve oleh pemanggil lewat resolve() dari $app/paths. -->
    <a
      href={backHref}
      class="text-brand-strong hover:bg-brand-soft/60 inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-full pr-3 pl-1.5 text-sm font-semibold transition-colors"
    >
      <svg
        class="size-5"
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
    <h1 class="text-ink min-w-0 flex-1 truncate text-base font-bold tracking-tight">{title}</h1>
    {@render children?.()}
  </div>
</div>
