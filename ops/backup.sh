#!/usr/bin/env bash
# Daily database backup (CMPM-20).
#   DATABASE_URL=postgres://... BACKUP_DIR=/var/backups/cmp ./ops/backup.sh
# Writes a compressed custom-format dump and keeps the last KEEP_DAYS days (default 30).
# Copy BACKUP_DIR off the server (e.g. rclone/S3) — a backup on the same disk is not a backup.
set -euo pipefail

: "${DATABASE_URL:?Set DATABASE_URL}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-30}"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
FILE="$BACKUP_DIR/cmp-$STAMP.dump"

mkdir -p "$BACKUP_DIR"
pg_dump --format=custom --no-owner --no-privileges --file="$FILE" "$DATABASE_URL"
# Checksum by file name so it can be verified wherever the backup is copied.
(cd "$BACKUP_DIR" && { sha256sum "cmp-$STAMP.dump" 2>/dev/null || shasum -a 256 "cmp-$STAMP.dump"; } > "cmp-$STAMP.dump.sha256")
echo "Backup written: $FILE ($(du -h "$FILE" | cut -f1))"

# Retention: only files this script created (cmp-*.dump) in BACKUP_DIR, older than KEEP_DAYS.
find "$BACKUP_DIR" -maxdepth 1 -name 'cmp-*.dump*' -type f -mtime +"$KEEP_DAYS" -print -delete
