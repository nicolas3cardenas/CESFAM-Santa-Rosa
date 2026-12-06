#!/usr/bin/env bash
# Revisión rápida del servidor (plan de mantención: control semanal y chequeo antes de una presentación).
#
#   sudo bash verificar.sh
set -uo pipefail

APP="${APP:-/opt/cesfam}"
BD="cesfam_santa_rosa"
URL="$(grep '^FRONTEND_URL=' "$APP/backend/.env" 2>/dev/null | cut -d= -f2-)"
HOST="${URL#https://}"
ok() { echo "  [ok]    $*"; }
mal() { echo "  [FALLA] $*"; }

echo "Servicios"
for s in postgresql cesfam-api caddy; do
  if systemctl is-active --quiet "$s"; then ok "$s encendido"; else mal "$s apagado  (sudo systemctl start $s)"; fi
done

echo "Sistema"
if curl -fsS http://127.0.0.1:3001/api/salud >/dev/null 2>&1; then ok "la API responde"; else mal "la API no responde  (sudo journalctl -u cesfam-api -n 40 --no-pager)"; fi
CODIGO="$(curl -s -o /dev/null -w '%{http_code}' "$URL/" || true)"
if [[ "$CODIGO" == "200" ]]; then ok "$URL responde por HTTPS"; else mal "$URL no responde (código $CODIGO)"; fi
FIN="$(echo | openssl s_client -connect "$HOST:443" -servername "$HOST" 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)"
[[ -n "$FIN" ]] && ok "el certificado vence el $FIN (se renueva solo)" || mal "no pude leer el certificado"

echo "Datos"
USUARIOS="$(runuser -u postgres -- psql -d "$BD" -tAc 'SELECT count(*) FROM usuario' 2>/dev/null || echo '?')"
CARGAS="$(runuser -u postgres -- psql -d "$BD" -tAc 'SELECT count(*) FROM carga_rem' 2>/dev/null || echo '?')"
ok "usuarios: $USUARIOS, cargas de REM: $CARGAS"
ULTIMO="$(ls -t /var/backups/cesfam 2>/dev/null | head -1)"
[[ -n "$ULTIMO" ]] && ok "último respaldo: $ULTIMO" || mal "no hay respaldos"

echo "Recursos"
ok "disco: $(df -h / | awk 'NR==2 {print $3 " usados de " $2 " (" $5 ")"}')"
ok "memoria libre: $(free -m | awk 'NR==2 {print $7 " MB"}')"
echo "Actualizaciones de seguridad de paquetes pendientes: $(apt list --upgradable 2>/dev/null | grep -ci security || true)"
