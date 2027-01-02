<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { auth, emailToUsername, signIn, signOut } from '$shared/auth';
  import BrandLogo from '$shared/ui/BrandLogo.svelte';
  import Button from '$shared/ui/Button.svelte';
  import Input from '$shared/ui/Input.svelte';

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

<main
  class="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 pt-[calc(2.5rem+env(safe-area-inset-top))] pb-[calc(2.5rem+env(safe-area-inset-bottom))]"
>
  <div class="glass-bar rounded-3xl p-6">
    <BrandLogo size="lg" class="mb-4" />

    <h1 class="text-ink text-2xl font-bold tracking-tight">Kasir Toko</h1>

    {#if auth.isLoggedIn}
      <p class="text-muted mt-1.5 text-sm leading-relaxed">
        Anda sudah masuk{currentUsername ? ` sebagai ${currentUsername}` : ''}.
      </p>

      <Button
        variant="secondary"
        fullWidth
        loading={signingOut}
        class="mt-6"
        onclick={handleSignOut}
      >
        Keluar
      </Button>
    {:else}
      <p class="text-muted mt-1.5 text-sm">Masuk dengan username atau email dan password.</p>

      <form class="mt-6 flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
        <Input
          label="Username atau email"
          bind:value={username}
          placeholder="username atau email@domain.com"
          autocomplete="username"
          autocapitalize="none"
          autocorrect="off"
          spellcheck={false}
          enterkeyhint="next"
        />

        <div class="flex flex-col gap-1.5">
          <label for="password" class="text-ink text-sm font-medium">Password</label>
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
              class="text-brand hover:text-brand-hover absolute inset-y-0 right-0 inline-flex items-center rounded-r-xl px-3.5 text-sm font-semibold"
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

        <div class="mt-1">
          <Button type="submit" fullWidth {loading}>{loading ? 'Memproses...' : 'Masuk'}</Button>
        </div>
      </form>
    {/if}
  </div>
</main>
