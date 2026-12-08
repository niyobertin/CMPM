#!/usr/bin/env bash
# Proves a backup can be restored (CMPM-20). Never touches the live database:
# it restores into a new, temporary database, checks it, then removes that temporary database.
#   PGHOST/PGUSER as usual, then: ./ops/restore-check.sh backups/cmp-20261208-020000.dump
set -euo pipefail

DUMP="${1:?Usage: restore-check.sh <backup.dump>}"
CHECK_DB="cmp_restore_check_$(date +%s)"

if [ -f "$DUMP.sha256" ]; then
  (cd "$(dirname "$DUMP")" && (sha256sum -c "$(basename "$DUMP").sha256" 2>/dev/null || shasum -a 256 -c "$(basename "$DUMP").sha256"))
fi

createdb "$CHECK_DB"
trap 'dropdb --if-exists "$CHECK_DB"' EXIT
pg_restore --no-owner --no-privileges --exit-on-error --dbname="$CHECK_DB" "$DUMP"

echo "Restored into $CHECK_DB. Row counts:"
psql --no-psqlrc -d "$CHECK_DB" -At -F ' | ' -c "
  SELECT 'migrations', count(*) FROM migrations
  UNION ALL SELECT 'users', count(*) FROM users
  UNION ALL SELECT 'content_entries', count(*) FROM content_entries
  UNION ALL SELECT 'donations', count(*) FROM donations
  UNION ALL SELECT 'donors', count(*) FROM donors
  UNION ALL SELECT 'gifts', count(*) FROM gifts
  UNION ALL SELECT 'students', count(*) FROM students
  UNION ALL SELECT 'audit_logs', count(*) FROM audit_logs;"
LATEST=$(psql --no-psqlrc -d "$CHECK_DB" -At -c "SELECT name FROM migrations ORDER BY id DESC LIMIT 1")
echo "Latest migration in backup: $LATEST"
echo "Restore check passed."
