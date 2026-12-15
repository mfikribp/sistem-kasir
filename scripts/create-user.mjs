#!/usr/bin/env node
// Buat akun staf: email internal, auto-confirm, display_name terisi (profil dibuat trigger).
// Pakai:  node scripts/create-user.mjs --username kasir1 --name "Andi" [--password "...."]
// Tanpa --password, kata sandi acak dibuat dan DITAMPILKAN SEKALI. Minimal 12 karakter.
import {
  adminClient,
  parseArgs,
  validUsername,
  usernameToEmail,
  generatePassword,
  fail
} from './_admin.mjs';

const args = parseArgs(process.argv.slice(2));
const username = String(args.username ?? '')
  .trim()
  .toLowerCase();
const name = String(args.name ?? '').trim();
let password = typeof args.password === 'string' ? args.password : null;

if (!validUsername(username))
  fail('--username wajib: 3-30 karakter huruf kecil, angka, titik, garis bawah, atau strip.');
if (name.length < 1 || name.length > 60)
  fail('--name wajib (1-60 karakter), dipakai sebagai nama kasir di laporan.');
if (password !== null && password.length < 12) fail('Kata sandi minimal 12 karakter.');
const generated = password === null;
if (generated) password = generatePassword();

const admin = adminClient();
const email = usernameToEmail(username);

const { data, error } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { display_name: name }
});
if (error) fail(`Gagal membuat akun: ${error.message}`);

// Pastikan profil ada (trigger seharusnya sudah membuatnya).
const { error: pErr } = await admin
  .from('profiles')
  .upsert({ id: data.user.id, display_name: name }, { onConflict: 'id' });
if (pErr) fail(`Akun dibuat tetapi profil gagal diisi: ${pErr.message}`);

console.log(`Akun dibuat.\n  username : ${username}\n  email    : ${email}\n  nama     : ${name}`);
if (generated)
  console.log(
    `  password : ${password}\n(Tampil sekali. Berikan ke orangnya lewat jalur aman, jangan simpan di chat umum.)`
  );
