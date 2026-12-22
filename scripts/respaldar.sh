#!/bin/sh
# Se ejecuta dentro del contenedor: docker compose exec db sh /scripts/respaldar.sh
set -eu
ARCHIVO="${RESPALDOS:-/respaldos}/cartera-$(date +%Y%m%d-%H%M%S).sql"
export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
mysqldump -uroot --single-transaction --no-tablespaces --result-file="$ARCHIVO" "$MYSQL_DATABASE"
echo "Respaldo creado: $(basename "$ARCHIVO")"
