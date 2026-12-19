<script lang="ts">
  import type { Snippet } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { createId } from './ids';
  import { motionDuration } from './motion';

  interface Props {
    open?: boolean;
    title: string;
    dismissible?: boolean;
    onclose?: () => void;
    children: Snippet;
  }

  let { open = $bindable(false), title, dismissible = true, onclose, children }: Props = $props();

  const titleId = createId('sheet-title');
  const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  // Diisi oleh action saat panel tampil; bukan state, tidak dipakai di template.
  let panelEl: HTMLElement | null = null;

  function close() {
    if (!dismissible) return;
    open = false;
    onclose?.();
  }

  /** Pindahkan fokus ke dalam dialog; kembalikan ke tombol pembuka saat ditutup. */
  function focusOnMount(node: HTMLElement) {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelEl = node;
    node.focus();
    return {
      destroy() {
        panelEl = null;
        opener?.focus();
      }
    };
  }

  /** Tab berputar di dalam dialog (aria-modal). */
  function trapTab(event: KeyboardEvent, panel: HTMLElement) {
    const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Tab' && panelEl) trapTab(event, panelEl);
  }

  // Selama terbuka: dengarkan Esc/Tab dan kunci scroll latar.
  $effect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeydown);
    return () => {
      window.removeEventListener('keydown', handleKeydown);
      document.body.style.overflow = previousOverflow;
    };
  });
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-end justify-center">
    <button
      type="button"
      tabindex="-1"
      aria-hidden="true"
      class="absolute inset-0 cursor-default bg-ink/45 backdrop-blur-[2px]"
      onclick={close}
      transition:fade={{ duration: motionDuration(150) }}
    ></button>
    <div
      use:focusOnMount
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabindex="-1"
      class="relative flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-3xl bg-paper shadow-[var(--shadow-sheet)] focus:outline-none"
      transition:fly={{ y: 56, duration: motionDuration(220) }}
    >
      <div class="flex shrink-0 flex-col bg-surface rounded-t-3xl border-b border-line">
        <div class="flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <span class="h-1 w-10 rounded-full bg-line-strong"></span>
        </div>
        <div class="flex items-center justify-between gap-3 pt-0.5 pb-2 pr-2 pl-5">
          <h2 id={titleId} class="text-lg font-bold tracking-tight text-ink">{title}</h2>
          <button
            type="button"
            disabled={!dismissible}
            aria-label="Tutup panel"
            class="text-muted hover:text-ink hover:bg-paper flex size-11 items-center justify-center rounded-full transition-colors disabled:opacity-50"
            onclick={close}
          >
            <svg
              class="size-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>
      <div
        class="overflow-y-auto overscroll-contain px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        {@render children()}
      </div>
    </div>
  </div>
{/if}
