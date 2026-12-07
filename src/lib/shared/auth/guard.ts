import { redirect } from '@sveltejs/kit';
import { auth, initAuth } from './session.svelte';

export const LOGIN_PATH = '/login';

export function isLoginPath(pathname: string): boolean {
  return pathname === LOGIN_PATH || pathname.startsWith(`${LOGIN_PATH}/`);
}

/** Dipanggil dari load() di src/routes/+layout.ts (dipasang di T-006). */
export async function requireLogin(pathname: string): Promise<void> {
  await initAuth();
  if (!auth.isLoggedIn && !isLoginPath(pathname)) {
    redirect(307, LOGIN_PATH);
  }
}
