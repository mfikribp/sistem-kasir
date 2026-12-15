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
      class="absolute inset-0 cursor-default bg-ink/40"
      onclick={close}
      transition:fade={{ duration: motionDuration(150) }}
    ></button>
    <div
      use:focusOnMount
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabindex="-1"
      class="relative flex max-h-[85dvh] w-full max-w-xl flex-col rounded-t-2xl bg-paper focus:outline-none"
      transition:fly={{ y: 48, duration: motionDuration(200) }}
    >
      <div class="flex items-center justify-between gap-3 border-b border-line py-1 pr-2 pl-4">
        <h2 id={titleId} class="text-lg font-semibold text-ink">{title}</h2>
        <button
          type="button"
          disabled={!dismissible}
          class="text-brand h-11 min-w-11 rounded-lg px-3 text-base font-medium disabled:opacity-50"
          onclick={close}
        >
          Tutup
        </button>
      </div>
      <div
        class="overflow-y-auto overscroll-contain px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        {@render children()}
      </div>
    </div>
  </div>
{/if}
