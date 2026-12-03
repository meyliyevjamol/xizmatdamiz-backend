#!/usr/bin/env sh
# Run ON THE SERVER: restore a dump made by backup.sh. Current data is replaced,
# so a fresh "before-restore" backup is taken first.
#   sh /srv/apps/xizmatdamiz24/backend/scripts/restore.sh /srv/apps/backups/xizmatdamiz24-....dump
set -eu
[ -f "${1:-}" ] || { echo "usage: restore.sh <file.dump>"; exit 1; }
sh "$(dirname "$0")/backup.sh" before-restore
docker exec -i apps-db-1 pg_restore -U xizmat -d xizmatdamiz24 --clean --if-exists --no-owner < "$1"
echo "restored $1"
