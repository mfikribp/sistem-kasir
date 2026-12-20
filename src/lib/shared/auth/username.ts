// Pemetaan username -> email internal. HARUS identik dengan scripts/_admin.mjs.
export const INTERNAL_EMAIL_DOMAIN = 'biban.com';
export const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

export function isValidUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username);
}

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email);
}

/** Email internal untuk username, atau null bila username tidak valid. */
export function usernameToEmail(input: string): string | null {
  const username = normalizeUsername(input);
  return isValidUsername(username) ? `${username}@${INTERNAL_EMAIL_DOMAIN}` : null;
}

/** Terima username atau email untuk login; kembalikan email yang siap dipakai Supabase Auth. */
export function identifierToEmail(input: string): string | null {
  const normalized = normalizeUsername(input);
  if (normalized.includes('@')) {
    return isValidEmail(normalized) ? normalized : null;
  }
  return usernameToEmail(normalized);
}

/** Kebalikan usernameToEmail, dipakai untuk menampilkan nama di layar. */
export function emailToUsername(email: string | null | undefined): string | null {
  const suffix = `@${INTERNAL_EMAIL_DOMAIN}`;
  if (!email || !email.endsWith(suffix)) return null;
  return email.slice(0, -suffix.length);
}
