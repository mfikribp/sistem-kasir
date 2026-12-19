<script lang="ts">
  import { browser } from '$app/environment';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { auth, emailToUsername, isLoginPath, signOut } from '$shared/auth';
  import ToastHost from '$shared/ui/ToastHost.svelte';
  import { onMount } from 'svelte';
  import '../app.css';

  let { children } = $props();

  // Daftarkan service worker untuk PWA (bukan di WebView APK Capacitor) dan segarkan saat ada versi baru.
  onMount(() => {
    if (!browser) return;
    let disposed = false;

    void (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (Capacitor.isNativePlatform() || disposed) return;
      } catch {
        // Bukan lingkungan Capacitor; lanjut daftar service worker.
      }

      if (!('serviceWorker' in navigator)) return;

      let refreshing = false;
      const hadController = Boolean(navigator.serviceWorker.controller);
      const onControllerChange = () => {
        if (!hadController || refreshing) return;
        refreshing = true;
        window.location.reload();
      };
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

      try {
        const { registerSW } = await import('virtual:pwa-register');
        registerSW({
          immediate: true,
          onRegisteredSW(_swUrl, registration) {
            if (!registration) return;
            window.setInterval(
              () => {
                void registration.update();
              },
              60 * 60 * 1000
            );
          }
        });
      } catch {
        // Mode dev tanpa SW atau browser tidak mendukung.
      }
    })();

    return () => {
      disposed = true;
    };
  });

  // Ikon: SVG inline sederhana (tanpa pustaka ikon).
  const tabs = [
    {
      href: '/kasir',
      label: 'Kasir',
      d: 'M3 4h2l2.4 11h10.2l2-8H6.2 M9 20h.01 M17 20h.01'
    },
    {
      href: '/riwayat',
      label: 'Riwayat',
      d: 'M12 7v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z'
    },
    {
      href: '/produk',
      label: 'Produk',
      d: 'M12 3l9 5v8l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v8'
    },
    {
      href: '/laporan',
      label: 'Laporan',
      d: 'M5 21V10 M12 21V4 M19 21v-8'
    }
  ] as const;

  const showShell = $derived(auth.isLoggedIn && !isLoginPath(page.url.pathname));

  const username = $derived(emailToUsername(auth.user?.email));

  function isActive(href: string): boolean {
    const path = page.url.pathname;
    return path === href || path.startsWith(`${href}/`);
  }

  async function handleSignOut() {
    await signOut();
    await goto(resolve('/login'));
  }
</script>

{#if showShell}
  <div class="mx-auto flex min-h-dvh max-w-xl flex-col">
    <header class="topbar-glass flex h-13 items-center justify-between px-4">
      <div class="flex min-w-0 items-center gap-2.5">
        <span
          class="bg-brand flex size-8 shrink-0 items-center justify-center rounded-xl text-white"
          aria-hidden="true"
        >
          <svg
            class="size-4.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M4 9l1.5-5h13L20 9" />
            <path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" />
            <path d="M9 14h6" />
          </svg>
        </span>
        <div class="min-w-0 leading-tight">
          <p class="text-ink truncate text-sm font-bold tracking-tight">Kasir Toko</p>
          {#if username}
            <p class="text-muted truncate text-xs">{username}</p>
          {/if}
        </div>
      </div>
      <button
        type="button"
        class="text-muted hover:text-ink hover:bg-paper inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors"
        onclick={handleSignOut}
      >
        <span>Keluar</span>
        <svg
          class="size-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
      </button>
    </header>

    <main class="flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
      {@render children()}
    </main>

    <nav
      class="nav-glass fixed inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)]"
      aria-label="Menu utama"
    >
      <ul class="mx-auto grid max-w-xl grid-cols-4 px-2 py-1.5">
        {#each tabs as tab (tab.href)}
          {@const active = isActive(tab.href)}
          <li>
            <a
              href={resolve(tab.href)}
              aria-current={active ? 'page' : undefined}
              class="flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs transition-colors {active
                ? 'text-brand font-semibold'
                : 'text-muted hover:text-ink font-medium'}"
            >
              <span
                class="flex h-7 w-12 items-center justify-center rounded-full transition-colors {active
                  ? 'bg-brand-soft'
                  : 'bg-transparent'}"
              >
                <svg
                  class="size-5.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width={active ? '2.2' : '1.9'}
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d={tab.d} />
                </svg>
              </span>
              <span>{tab.label}</span>
            </a>
          </li>
        {/each}
      </ul>
    </nav>
  </div>
{:else}
  {@render children()}
{/if}
<ToastHost />
