#!/usr/bin/env bash
# Deja la base de datos como al principio, con los datos de demostración. BORRA todo lo que se haya cargado.
# Úselo antes de la presentación para partir limpio.
#
#   sudo bash reiniciar_datos.sh
set -euo pipefail

APP="${APP:-/opt/cesfam}"
[[ $EUID -eq 0 ]] || { echo "Ejecute con sudo:  sudo bash reiniciar_datos.sh" >&2; exit 1; }
[[ -f /root/.cesfam_admin_url ]] || { echo "Falta /root/.cesfam_admin_url (lo crea instalar.sh)." >&2; exit 1; }

echo "Respaldo previo..."
/usr/local/bin/cesfam-respaldo

systemctl stop cesfam-api
cd "$APP/backend"
sudo -u cesfam -H env HOME="$APP" npm_config_cache="$APP/.npm" DATABASE_ADMIN_URL="$(cat /root/.cesfam_admin_url)" npm run db:crear -- --forzar
systemctl start cesfam-api
for _ in $(seq 1 30); do curl -fsS http://127.0.0.1:3001/api/salud >/dev/null 2>&1 && break; sleep 1; done
curl -fsS http://127.0.0.1:3001/api/salud >/dev/null 2>&1 || { echo "ERROR: la API no responde." >&2; exit 1; }
echo "Listo: base de datos en su estado inicial. Cuentas (clave ClaveDemo2026): subdireccion@demo.cl, directora@demo.cl, gestor@demo.cl, jefe.matronas@demo.cl"
