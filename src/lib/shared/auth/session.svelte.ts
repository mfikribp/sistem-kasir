import { supabase } from '$lib/supabase/client';
import type { Session } from '@supabase/supabase-js';
import { getErrorMessage } from '../utils/errors';
import { loginFailedMessage } from './messages';
import { identifierToEmail } from './username';

class AuthStore {
  /** true setelah sesi tersimpan selesai dibaca (aman dipakai untuk guard). */
  ready = $state(false);
  session = $state.raw<Session | null>(null);
  user = $derived(this.session?.user ?? null);
  isLoggedIn = $derived(this.session !== null);
}

export const auth = new AuthStore();

let initPromise: Promise<void> | null = null;

/** Aman dipanggil berkali-kali; pembacaan sesi hanya berjalan sekali. */
export function initAuth(): Promise<void> {
  initPromise ??= start();
  return initPromise;
}

async function start(): Promise<void> {
  // Callback hanya mengisi state; jangan memanggil method Supabase lain di dalamnya.
  supabase.auth.onAuthStateChange((_event, session) => {
    auth.session = session;
  });
  try {
    const { data } = await supabase.auth.getSession();
    auth.session = data.session;
  } catch {
    auth.session = null;
  } finally {
    auth.ready = true;
  }
}

export type SignInResult = { ok: true } | { ok: false; message: string };

export async function signIn(identifier: string, password: string): Promise<SignInResult> {
  const email = identifierToEmail(identifier);
  if (!email || password === '') {
    return { ok: false, message: loginFailedMessage() };
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
  return { ok: true };
}

/** Keluar hanya di perangkat ini (scope local), tidak memutus sesi di perangkat lain. */
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) {
    auth.session = null;
  }
}
