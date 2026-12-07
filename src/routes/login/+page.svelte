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
      errorMessage = 'Isi username dan password.';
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

<main class="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-10">
  <h1 class="text-3xl font-bold tracking-tight">Kasir Toko</h1>

  {#if auth.isLoggedIn}
    <p class="text-muted mt-2 text-base">
      Anda sudah masuk{currentUsername ? ` sebagai ${currentUsername}` : ''}.
    </p>

    <button
      type="button"
      onclick={handleSignOut}
      disabled={signingOut}
      class="border-line mt-8 h-12 w-full rounded-xl border bg-white text-base font-semibold disabled:opacity-60"
    >
      {signingOut ? 'Keluar...' : 'Keluar'}
    </button>
  {:else}
    <p class="text-muted mt-2 text-base">Masuk dengan username dan password.</p>

    <form class="mt-8 flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
      <div>
        <label for="username" class="mb-1 block text-sm font-medium">Username</label>
        <input
          id="username"
          name="username"
          type="text"
          bind:value={username}
          autocomplete="username"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          enterkeyhint="next"
          class="border-line h-12 w-full rounded-xl border bg-white px-4 text-base"
        />
      </div>

      <div>
        <label for="password" class="mb-1 block text-sm font-medium">Password</label>
        <div class="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            bind:value={password}
            autocomplete="current-password"
            enterkeyhint="go"
            class="border-line h-12 w-full rounded-xl border bg-white py-0 pr-28 pl-4 text-base"
          />
          <button
            type="button"
            onclick={() => (showPassword = !showPassword)}
            aria-pressed={showPassword}
            class="text-brand absolute inset-y-0 right-0 px-4 text-sm font-medium"
          >
            {showPassword ? 'Sembunyikan' : 'Tampilkan'}
          </button>
        </div>
      </div>

      {#if errorMessage}
        <p role="alert" class="text-danger text-sm">{errorMessage}</p>
      {/if}

      <button
        type="submit"
        disabled={loading}
        class="bg-brand mt-2 h-12 w-full rounded-xl text-base font-semibold text-white disabled:opacity-60"
      >
        {loading ? 'Memproses...' : 'Masuk'}
      </button>
    </form>
  {/if}
</main>
