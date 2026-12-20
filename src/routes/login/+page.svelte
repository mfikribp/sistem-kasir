<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { auth, emailToUsername, signIn, signOut } from '$shared/auth';

  let username = $state('');
  let password = $state('');
  let showPassword = $state(false);
  let loading = $state(false);
  let signingOut = $state(false);
  let errorMessage = $state<string | null>(null);

  const currentUsername = $derived(emailToUsername(auth.user?.email));

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (loading) return;
    errorMessage = null;

    if (username.trim() === '' || password === '') {
      errorMessage = 'Isi username atau email dan password.';
      return;
    }

    loading = true;
    const result = await signIn(username, password);
    loading = false;

    if (!result.ok) {
      errorMessage = result.message;
      password = '';
      return;
    }

    await goto(resolve('/kasir'));
  }

  async function handleSignOut() {
    signingOut = true;
    await signOut();
    signingOut = false;
    username = '';
    password = '';
  }
</script>

<svelte:head>
  <title>Masuk - Kasir Toko</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 py-10">
  <div class="card-surface rounded-3xl p-6">
    <div
      class="bg-brand mb-4 flex size-12 items-center justify-center rounded-2xl text-white shadow-xs"
      aria-hidden="true"
    >
      <svg
        class="size-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.1"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M4 9l1.5-5h13L20 9" />
        <path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" />
        <path d="M9 14h6" />
      </svg>
    </div>

    <h1 class="text-ink text-2xl font-bold tracking-tight">Kasir Toko</h1>

    {#if auth.isLoggedIn}
      <p class="text-muted mt-1.5 text-sm leading-relaxed">
        Anda sudah masuk{currentUsername ? ` sebagai ${currentUsername}` : ''}.
      </p>

      <button
        type="button"
        onclick={handleSignOut}
        disabled={signingOut}
        class="border-line text-ink hover:bg-paper mt-6 h-12 w-full rounded-xl border bg-white text-base font-semibold transition-colors active:scale-[0.98] disabled:opacity-60"
      >
        {signingOut ? 'Keluar...' : 'Keluar'}
      </button>
    {:else}
      <p class="text-muted mt-1.5 text-sm">Masuk dengan username atau email dan password.</p>

      <form class="mt-6 flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
        <div>
          <label for="username" class="text-ink mb-1.5 block text-sm font-medium"
            >Username atau email</label
          >
          <input
            id="username"
            name="username"
            type="text"
            bind:value={username}
            placeholder="username atau email@domain.com"
            autocomplete="username"
            autocapitalize="none"
            autocorrect="off"
            spellcheck="false"
            enterkeyhint="next"
            class="border-line bg-surface text-ink focus:border-brand focus:ring-brand-ring h-12 w-full rounded-xl border px-3.5 text-base transition-[border-color,box-shadow] focus:ring-3 focus:outline-none"
          />
        </div>

        <div>
          <label for="password" class="text-ink mb-1.5 block text-sm font-medium">Password</label>
          <div class="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              bind:value={password}
              autocomplete="current-password"
              enterkeyhint="go"
              class="border-line bg-surface text-ink focus:border-brand focus:ring-brand-ring h-12 w-full rounded-xl border py-0 pr-28 pl-3.5 text-base transition-[border-color,box-shadow] focus:ring-3 focus:outline-none"
            />
            <button
              type="button"
              onclick={() => (showPassword = !showPassword)}
              aria-pressed={showPassword}
              class="text-brand hover:text-brand-hover absolute inset-y-0 right-0 px-3.5 text-sm font-semibold"
            >
              {showPassword ? 'Sembunyikan' : 'Tampilkan'}
            </button>
          </div>
        </div>

        {#if errorMessage}
          <p
            role="alert"
            class="bg-danger-soft text-danger rounded-xl px-3.5 py-2.5 text-sm font-medium"
          >
            {errorMessage}
          </p>
        {/if}

        <button
          type="submit"
          disabled={loading}
          class="bg-brand hover:bg-brand-hover mt-1 h-12 w-full rounded-xl text-base font-semibold text-white shadow-xs transition-[background-color,transform] active:scale-[0.98] disabled:opacity-60"
        >
          {loading ? 'Memproses...' : 'Masuk'}
        </button>
      </form>
    {/if}
  </div>
</main>
