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
    <header class="border-line flex h-12 items-center justify-between border-b bg-white px-4">
      <span class="truncate text-sm font-semibold">{username}</span>
      <button
        type="button"
        class="text-brand min-h-11 min-w-11 px-3 text-sm font-medium"
        onclick={handleSignOut}
      >
        Keluar
      </button>
    </header>

    <main class="flex-1 pb-[calc(3.5rem+env(safe-area-inset-bottom))]">
      {@render children()}
    </main>

    <nav
      class="border-line fixed inset-x-0 bottom-0 border-t bg-white pb-[env(safe-area-inset-bottom)]"
      aria-label="Menu utama"
    >
      <ul class="mx-auto grid max-w-xl grid-cols-4">
        {#each tabs as tab (tab.href)}
          {@const active = isActive(tab.href)}
          <li>
            <a
              href={resolve(tab.href)}
              aria-current={active ? 'page' : undefined}
              class="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium {active
                ? 'bg-brand-soft text-brand'
                : 'text-muted'}"
            >
              <svg
                class="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d={tab.d} />
              </svg>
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
