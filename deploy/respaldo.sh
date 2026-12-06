#!/usr/bin/env bash
# Respaldo de la base de datos (pg_dump en formato comprimido) con verificación y limpieza de los antiguos.
# Lo ejecuta cron cada noche a las 02:30 (instalar.sh lo deja en /usr/local/bin/cesfam-respaldo).
#
#   BD=nombre   base a respaldar               (por defecto cesfam_santa_rosa)
#   DEST=ruta   carpeta de los respaldos       (por defecto /var/backups/cesfam, solo accesible por root)
#   DIAS=n      días que se conserva cada uno  (por defecto 14)
#   RESPALDO_S3=s3://bucket/carpeta   copia además el archivo a S3 (opcional; requiere AWS CLI y permisos)
#
# Restaurar (detener antes la API: sudo systemctl stop cesfam-api):
#   sudo sh -c 'runuser -u postgres -- pg_restore --clean --if-exists --no-owner -d cesfam_santa_rosa < /var/backups/cesfam/ARCHIVO.dump'
# (se lee por entrada estándar porque la carpeta de respaldos es solo de root)
set -euo pipefail

BD="${BD:-cesfam_santa_rosa}"
DEST="${DEST:-/var/backups/cesfam}"
DIAS="${DIAS:-14}"

install -d -m 700 "$DEST"
ARCHIVO="$DEST/${BD}_$(date +%Y%m%d_%H%M%S).dump"

runuser -u postgres -- pg_dump -Fc "$BD" > "$ARCHIVO"
chmod 600 "$ARCHIVO"

# Comprobar que el archivo se puede leer (un respaldo que no se puede restaurar no sirve)
if ! runuser -u postgres -- pg_restore --list < "$ARCHIVO" > /dev/null; then
  echo "$(date '+%F %T') ERROR: el respaldo $ARCHIVO no se puede leer" >&2
  exit 1
fi

if [[ -n "${RESPALDO_S3:-}" ]]; then
  aws s3 cp "$ARCHIVO" "${RESPALDO_S3%/}/" --only-show-errors
fi

find "$DEST" -name "${BD}_*.dump" -mtime +"$DIAS" -delete
echo "$(date '+%F %T') Respaldo OK: $ARCHIVO ($(du -h "$ARCHIVO" | cut -f1))"
