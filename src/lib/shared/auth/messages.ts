import { getErrorMessage } from '../utils/errors';

/**
 * Pesan seragam untuk SEMUA kegagalan login (username salah, password salah,
 * atau username tidak valid). Jangan dibedakan (docs/SECURITY.md).
 */
export function loginFailedMessage(): string {
  return getErrorMessage(new Error('Invalid login credentials'));
}
