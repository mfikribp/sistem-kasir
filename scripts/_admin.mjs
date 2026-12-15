// Bantuan bersama untuk skrip admin. JANGAN dijalankan di CI dan JANGAN commit .env.admin.
import { createClient } from '@supabase/supabase-js';
import { existsSync, readFileSync } from 'node:fs';

export function loadEnvAdmin(path = '.env.admin') {
  if (!existsSync(path)) {
    fail(`Berkas ${path} tidak ditemukan. Salin dari .env.admin.example lalu isi nilainya.`);
  }
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    process.env[m[1]] ??= m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

export function adminClient() {
  loadEnvAdmin();
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) fail('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi di .env.admin');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

// Email internal untuk username. HARUS sama dengan pemetaan di halaman login (T-005).
export function usernameToEmail(username) {
  const domain = process.env.INTERNAL_EMAIL_DOMAIN || 'biban.com';
  return `${username}@${domain}`;
}

export function validUsername(u) {
  return typeof u === 'string' && /^[a-z0-9._-]{3,30}$/.test(u);
}

export function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue;
    const key = argv[i].slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[key] = true;
    else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

export async function findUserByEmail(admin, email) {
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`Gagal membaca daftar akun: ${error.message}`);
    const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

// Kata sandi acak 16 karakter (huruf besar, kecil, angka, simbol) dari crypto.
import { randomInt } from 'node:crypto';
export function generatePassword(length = 16) {
  const sets = [
    'ABCDEFGHJKLMNPQRSTUVWXYZ',
    'abcdefghijkmnopqrstuvwxyz',
    '23456789',
    '!@#$%^&*-_=+'
  ];
  const all = sets.join('');
  const chars = sets.map((s) => s[randomInt(s.length)]);
  while (chars.length < length) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function fail(msg) {
  console.error(`Error: ${msg}`);
  process.exit(1);
}
