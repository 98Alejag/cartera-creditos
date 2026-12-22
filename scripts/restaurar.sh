#!/bin/sh
# Uso: docker compose exec db sh /scripts/restaurar.sh ARCHIVO.sql [base_destino]
# Restaura en una base aparte para revisarla antes de tocar la original.
set -eu
ARCHIVO="${RESPALDOS:-/respaldos}/$1"
DESTINO="${2:-cartera_restaurada}"
export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
[ -f "$ARCHIVO" ] || { echo "No existe $ARCHIVO"; exit 1; }
mysql -uroot -e "CREATE DATABASE IF NOT EXISTS \`$DESTINO\`"
mysql -uroot "$DESTINO" < "$ARCHIVO"
mysql -uroot "$DESTINO" -e "SELECT (SELECT COUNT(*) FROM creditos) AS creditos, (SELECT COUNT(*) FROM pagos) AS pagos, (SELECT SUM(saldo) FROM vista_creditos) AS saldo"
