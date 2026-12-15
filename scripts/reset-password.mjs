#!/usr/bin/env node
// Reset kata sandi akun staf.
// Pakai:  node scripts/reset-password.mjs --username kasir1 [--password "...."]
// Catatan: mengganti kata sandi tidak otomatis mengeluarkan sesi yang sudah terbuka.
// Untuk HP hilang, ikuti RUNBOOK bagian 4 (nonaktifkan/ban akun dulu).
import {
  adminClient,
  parseArgs,
  validUsername,
  usernameToEmail,
  findUserByEmail,
  generatePassword,
  fail
} from './_admin.mjs';

const args = parseArgs(process.argv.slice(2));
const username = String(args.username ?? '')
  .trim()
  .toLowerCase();
let password = typeof args.password === 'string' ? args.password : null;

if (!validUsername(username)) fail('--username wajib dan harus valid.');
if (password !== null && password.length < 12) fail('Kata sandi minimal 12 karakter.');
const generated = password === null;
if (generated) password = generatePassword();

const admin = adminClient();
const email = usernameToEmail(username);
const user = await findUserByEmail(admin, email);
if (!user) fail(`Akun ${email} tidak ditemukan.`);

const { error } = await admin.auth.admin.updateUserById(user.id, { password });
if (error) fail(`Gagal mengganti kata sandi: ${error.message}`);

console.log(`Kata sandi akun ${username} diganti.`);
if (generated)
  console.log(`  password baru : ${password}\n(Tampil sekali. Berikan lewat jalur aman.)`);
