#!/usr/bin/env bash
# Pone en el servidor la última versión del repositorio (plan de mantención: actualización de la aplicación).
# Hace un respaldo antes, baja los cambios con git, recompila el frontend y reinicia la API.
#
#   sudo bash actualizar.sh
#
# Ejecútelo desde la carpeta "deploy" del repositorio clonado.
set -euo pipefail

APP="${APP:-/opt/cesfam}"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ejecutar_como_cesfam() { sudo -u cesfam -H env HOME="$APP" npm_config_cache="$APP/.npm" "$@"; }

principal() {
  [[ $EUID -eq 0 ]] || { echo "Ejecute con sudo:  sudo bash actualizar.sh" >&2; exit 1; }
  [[ -d "$APP/backend" ]] || { echo "No está instalado en $APP. Use instalar.sh." >&2; exit 1; }

  echo "[1/5] Respaldo previo"
  /usr/local/bin/cesfam-respaldo

  echo "[2/5] Bajando los cambios del repositorio"
  # Descarta solo los arreglos de saltos de línea hechos a mano en deploy/ (git pull no puede pisar archivos modificados)
  git -C "$SRC" checkout -- deploy 2>/dev/null || true
  git -C "$SRC" pull --ff-only

  echo "[3/5] Copiando archivos"
  rsync -a --delete \
    --exclude node_modules --exclude .git --exclude .env --exclude dist --exclude .npm \
    --exclude backend/datos_demo --exclude resultados --exclude coverage \
    "$SRC/" "$APP/"
  chown -R cesfam:cesfam "$APP"
  chmod 755 "$APP"
  sed -i 's/\r$//' "$APP"/deploy/*
  install -m 755 "$APP/deploy/respaldo.sh" /usr/local/bin/cesfam-respaldo

  echo "[4/5] Dependencias y frontend"
  cd "$APP/backend"
  if [[ -f package-lock.json ]]; then ejecutar_como_cesfam npm ci --omit=dev; else ejecutar_como_cesfam npm install --omit=dev; fi
  cd "$APP/frontend"
  if [[ -f package-lock.json ]]; then ejecutar_como_cesfam npm ci; else ejecutar_como_cesfam npm install; fi
  ejecutar_como_cesfam env VITE_API_URL=/api npm run build
  chmod -R o+rX "$APP/frontend/dist"

  echo "[5/5] Reiniciando"
  systemctl restart cesfam-api
  for _ in $(seq 1 30); do curl -fsS http://127.0.0.1:3001/api/salud >/dev/null 2>&1 && break; sleep 1; done
  curl -fsS http://127.0.0.1:3001/api/salud >/dev/null 2>&1 || { journalctl -u cesfam-api -n 30 --no-pager; echo "ERROR: la API no responde." >&2; exit 1; }
  echo "Listo: versión nueva en línea."
}

# Todo el script vive dentro de una función para que bash lo lea completo antes de ejecutarlo:
# así git puede reemplazar este mismo archivo durante la actualización sin romper la ejecución.
principal "$@"
exit
