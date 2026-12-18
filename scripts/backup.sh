#!/usr/bin/env bash
# Dump database PostgreSQL schema `public` dari komputer admin (T-406, RUNBOOK.md bagian 3).
# Pakai: ./scripts/backup.sh [folder-tujuan]
set -euo pipefail

if [ -z "${DB_URL:-}" ] && [ -f ".env.admin" ]; then
  # Muat DB_URL dari .env.admin tanpa mengekspor rahasia lain ke shell induk.
  DB_URL=$(grep -E '^[[:space:]]*DB_URL=' .env.admin | tail -n 1 | cut -d '=' -f 2- | sed -E "s/^['\"]|['\"]$//g" || true)
fi

if [ -z "${DB_URL:-}" ]; then
  echo "Error: DB_URL belum diisi. Isi DB_URL di .env.admin atau environment." >&2
  exit 1
fi

if ! command -v pg_dump >/dev/null 2>&1; then
  echo "Error: pg_dump tidak ditemukan. Pasang PostgreSQL client tools terlebih dahulu." >&2
  exit 1
fi

BACKUP_DIR="${1:-../kasir-backups}"
mkdir -p "$BACKUP_DIR"

STAMP="$(date '+%F-%H%M%S')"
OUT_FILE="$BACKUP_DIR/kasir-${STAMP}.dump"

cleanup_partial() {
  if [ -f "$OUT_FILE" ] && [ ! -s "$OUT_FILE" ]; then
    rm -f "$OUT_FILE"
  fi
}
trap cleanup_partial EXIT

pg_dump "$DB_URL" --schema=public --format=custom --no-owner --file="$OUT_FILE"

trap - EXIT

echo "Backup selesai: $OUT_FILE"
echo "Simpan di tempat aman di luar repositori (minimal 4 minggu terakhir)."
