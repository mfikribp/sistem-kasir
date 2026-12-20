import { describe, expect, it } from 'vitest';
import { emailToUsername, identifierToEmail, usernameToEmail } from './username';

describe('usernameToEmail', () => {
  it('memetakan username ke email internal', () => {
    expect(usernameToEmail('fikri')).toBe('fikri@biban.com');
  });

  it('trim dan huruf kecil', () => {
    expect(usernameToEmail('  Fikri  ')).toBe('fikri@biban.com');
    expect(usernameToEmail('KASIR.1_a-b')).toBe('kasir.1_a-b@biban.com');
  });

  it('batas panjang 3 sampai 30', () => {
    expect(usernameToEmail('abc')).toBe('abc@biban.com');
    expect(usernameToEmail('a'.repeat(30))).toBe(`${'a'.repeat(30)}@biban.com`);
    expect(usernameToEmail('ab')).toBeNull();
    expect(usernameToEmail('a'.repeat(31))).toBeNull();
  });

  it('menolak karakter di luar a-z 0-9 . _ -', () => {
    expect(usernameToEmail('fi kri')).toBeNull();
    expect(usernameToEmail('fikri@biban.com')).toBeNull();
    expect(usernameToEmail('fikri!')).toBeNull();
  });

  it('menolak kosong atau spasi saja', () => {
    expect(usernameToEmail('')).toBeNull();
    expect(usernameToEmail('   ')).toBeNull();
  });
});

describe('identifierToEmail', () => {
  it('menerima username maupun email', () => {
    expect(identifierToEmail('kasir1')).toBe('kasir1@biban.com');
    expect(identifierToEmail('  KASIR1  ')).toBe('kasir1@biban.com');
    expect(identifierToEmail('Fikri@Gmail.com')).toBe('fikri@gmail.com');
    expect(identifierToEmail('kasir1@biban.com')).toBe('kasir1@biban.com');
  });

  it('menolak email atau username yang tidak valid', () => {
    expect(identifierToEmail('')).toBeNull();
    expect(identifierToEmail('ab')).toBeNull();
    expect(identifierToEmail('salah@')).toBeNull();
    expect(identifierToEmail('@domain.com')).toBeNull();
    expect(identifierToEmail('a b@domain.com')).toBeNull();
  });
});

describe('emailToUsername', () => {
  it('mengambil username dari email internal', () => {
    expect(emailToUsername('fikri@biban.com')).toBe('fikri');
  });

  it('null untuk email lain atau kosong', () => {
    expect(emailToUsername('fikri@gmail.com')).toBeNull();
    expect(emailToUsername(null)).toBeNull();
    expect(emailToUsername(undefined)).toBeNull();
  });
});
