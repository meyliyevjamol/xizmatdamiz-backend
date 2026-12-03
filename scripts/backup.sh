#!/usr/bin/env sh
# Run ON THE SERVER: dump the xizmatdamiz24 database into /srv/apps/backups (keeps the newest 30).
#   sh /srv/apps/xizmatdamiz24/backend/scripts/backup.sh [label]
set -eu
DIR=/srv/apps/backups
mkdir -p "$DIR"
F="$DIR/xizmatdamiz24-${1:-manual}-$(date +%Y%m%d-%H%M).dump"
docker exec apps-db-1 pg_dump -U xizmat -Fc xizmatdamiz24 > "$F"
echo "saved $F ($(du -h "$F" | cut -f1))"
# prune: keep the 30 newest dumps
ls -1t "$DIR"/xizmatdamiz24-*.dump | tail -n +31 | while read -r old; do rm -f -- "$old"; done
