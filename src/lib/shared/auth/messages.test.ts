import { describe, expect, it } from 'vitest';
import { loginFailedMessage } from './messages';

describe('loginFailedMessage', () => {
  it('memakai pesan seragam dari errors.ts', () => {
    expect(loginFailedMessage()).toBe('Username atau password salah');
  });
});
