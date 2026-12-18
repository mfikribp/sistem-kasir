#!/usr/bin/env node
// Nonaktifkan (ban) atau aktifkan kembali (unban) akun staf untuk prosedur HP hilang (RUNBOOK bagian 4).
// Pakai:
//   node scripts/ban-user.mjs --username kasir1 [--duration 876000h]
//   node scripts/ban-user.mjs --username kasir1 --unban
import {
  adminClient,
  fail,
  findUserByEmail,
  parseArgs,
  usernameToEmail,
  validUsername
} from './_admin.mjs';

const args = parseArgs(process.argv.slice(2));
const username = String(args.username ?? '')
  .trim()
  .toLowerCase();
const unban = Boolean(args.unban);
const duration =
  typeof args.duration === 'string' && args.duration.trim() ? args.duration.trim() : '876000h';

if (!validUsername(username)) fail('--username wajib dan harus valid.');
if (!unban && !/^\d+(ms|s|m|h)$/.test(duration)) {
  fail('--duration tidak valid. Contoh: 1h, 24h, atau 876000h.');
}

const admin = adminClient();
const email = usernameToEmail(username);
const user = await findUserByEmail(admin, email);
if (!user) fail(`Akun ${email} tidak ditemukan.`);

const banDuration = unban ? 'none' : duration;
const { error } = await admin.auth.admin.updateUserById(user.id, { ban_duration: banDuration });
if (error) fail(`Gagal mengubah status akun: ${error.message}`);

if (unban) {
  console.log(`Akun ${username} diaktifkan kembali (unban).`);
} else {
  console.log(`Akun ${username} dinonaktifkan (ban ${duration}).`);
}
