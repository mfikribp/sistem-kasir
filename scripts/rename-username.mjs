#!/usr/bin/env node
// Ubah username (email internal) akun staf tanpa mengubah UUID maupun riwayat transaksi.
// Pakai:
//   node scripts/rename-username.mjs --username kasir1 --new-username kasir_andi
import {
  adminClient,
  fail,
  findUserByEmail,
  parseArgs,
  usernameToEmail,
  validUsername
} from './_admin.mjs';

const args = parseArgs(process.argv.slice(2));
const oldUsername = String(args.username ?? '')
  .trim()
  .toLowerCase();
const newUsername = String(args['new-username'] ?? '')
  .trim()
  .toLowerCase();

if (!validUsername(oldUsername)) fail('--username lama wajib dan harus valid.');
if (!validUsername(newUsername)) {
  fail('--new-username wajib: 3-30 karakter huruf kecil, angka, titik, garis bawah, atau strip.');
}
if (oldUsername === newUsername) fail('--new-username harus berbeda dari --username lama.');

const admin = adminClient();
const oldEmail = usernameToEmail(oldUsername);
const newEmail = usernameToEmail(newUsername);

const user = await findUserByEmail(admin, oldEmail);
if (!user) fail(`Akun ${oldEmail} tidak ditemukan.`);

const existing = await findUserByEmail(admin, newEmail);
if (existing) fail(`Username baru ${newUsername} (${newEmail}) sudah dipakai akun lain.`);

const { error } = await admin.auth.admin.updateUserById(user.id, {
  email: newEmail,
  email_confirm: true
});
if (error) fail(`Gagal mengubah username: ${error.message}`);

console.log(
  `Username berhasil diubah.\n  lama : ${oldUsername} (${oldEmail})\n  baru : ${newUsername} (${newEmail})`
);
