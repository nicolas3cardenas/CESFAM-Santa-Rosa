#!/usr/bin/env bash
# Instala CESFAM Santa Rosa en un servidor Ubuntu 24.04 (por ejemplo, una instancia EC2 de AWS).
#
#   sudo bash instalar.sh DOMINIO [--reiniciar-bd]
#
#   DOMINIO         nombre que ya apunta a la IP del servidor (ej.: cesfam-santarosa.duckdns.org)
#   --reiniciar-bd  borra la base de datos y la deja de nuevo con los datos de demostración
#
# Se puede ejecutar más de una vez: conserva las claves y la base de datos que ya existen.
# Ejecútelo desde la carpeta "deploy" del repositorio clonado.
set -euo pipefail

DOMINIO="${1:-}"
REINICIAR_BD="no"
[[ "${2:-}" == "--reiniciar-bd" ]] && REINICIAR_BD="si"

APP="${APP:-/opt/cesfam}"
BD="cesfam_santa_rosa"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PASOS=13
N=0
paso() { N=$((N + 1)); echo; echo "[$N/$PASOS] $*"; }
fallar() { echo "ERROR: $*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || fallar "Ejecute con sudo:  sudo bash instalar.sh DOMINIO"
[[ "$DOMINIO" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$ ]] || fallar "Falta el dominio (en minúsculas). Ejemplo:  sudo bash instalar.sh cesfam-santarosa.duckdns.org"
[[ -f "$SRC/backend/package.json" && -f "$SRC/frontend/package.json" ]] || fallar "No encuentro backend/ y frontend/ junto a esta carpeta. Ejecute el script desde el repositorio clonado."

ejecutar_como_cesfam() { sudo -u cesfam -H env HOME="$APP" npm_config_cache="$APP/.npm" "$@"; }

paso "Paquetes base"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates gnupg git rsync openssl cron debian-keyring debian-archive-keyring apt-transport-https

paso "Node.js 22 (LTS)"
if ! command -v node >/dev/null 2>&1 || [[ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
echo "Node $(node -v), npm $(npm -v)"

paso "PostgreSQL 17"
if ! dpkg -l 2>/dev/null | grep -q '^ii  postgresql-[0-9]'; then
  apt-get install -y postgresql-common
  /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
  apt-get install -y postgresql-17 || apt-get install -y postgresql
fi
systemctl enable --now postgresql
for _ in $(seq 1 20); do runuser -u postgres -- pg_isready -q && break; sleep 1; done
runuser -u postgres -- pg_isready -q || fallar "PostgreSQL no quedó encendido."

paso "Caddy (servidor web con HTTPS automático)"
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

paso "Usuario del sistema y copia de la aplicación en $APP"
id cesfam >/dev/null 2>&1 || useradd --system --home-dir "$APP" --shell /usr/sbin/nologin cesfam
mkdir -p "$APP"
rsync -a --delete \
  --exclude node_modules --exclude .git --exclude .env --exclude dist --exclude .npm \
  --exclude backend/datos_demo --exclude resultados --exclude coverage \
  "$SRC/" "$APP/"
chown -R cesfam:cesfam "$APP"
chmod 755 "$APP"
# Si el repositorio pasó por Windows, los archivos de configuración pueden traer saltos de línea CRLF: se limpian.
sed -i 's/\r$//' "$APP"/deploy/*

paso "Claves y configuración (backend/.env)"
ENV="$APP/backend/.env"
if [[ ! -f "$ENV" ]]; then
  CLAVE_API="$(openssl rand -hex 24)"
  CLAVE_PG="$(openssl rand -hex 24)"
  JWT="$(openssl rand -hex 48)"
  cat > "$ENV" <<EOF
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://$DOMINIO
CORS_ORIGIN=https://$DOMINIO
TRUST_PROXY=1
DATABASE_URL=postgres://cesfam_api:$CLAVE_API@127.0.0.1:5432/$BD
API_DB_PASSWORD=$CLAVE_API
JWT_SECRET=$JWT
SESION_MINUTOS=30
SESION_MAX_HORAS=8
BCRYPT_RONDAS=10
LIMITE_AUTENTICACION=30
MODO_CORREO=consola
EOF
  chown cesfam:cesfam "$ENV"
  chmod 600 "$ENV"
  # La clave del administrador de la base solo la usan los scripts de este servidor (no la API).
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 -c "ALTER USER postgres PASSWORD '$CLAVE_PG'" >/dev/null
  umask 077
  echo "postgres://postgres:$CLAVE_PG@127.0.0.1:5432/$BD" > /root/.cesfam_admin_url
  echo "Claves nuevas generadas (quedan solo en este servidor)."
else
  sed -i "s|^FRONTEND_URL=.*|FRONTEND_URL=https://$DOMINIO|; s|^CORS_ORIGIN=.*|CORS_ORIGIN=https://$DOMINIO|" "$ENV"
  echo "Ya existía $ENV: se conservan las claves y se actualiza el dominio."
fi
[[ -f /root/.cesfam_admin_url ]] || fallar "Falta /root/.cesfam_admin_url. Borre $ENV y vuelva a ejecutar el script."

paso "Dependencias del backend"
cd "$APP/backend"
if [[ -f package-lock.json ]]; then ejecutar_como_cesfam npm ci --omit=dev; else ejecutar_como_cesfam npm install --omit=dev; fi

paso "Frontend: instalación y compilación (tarda un par de minutos)"
cd "$APP/frontend"
if [[ -f package-lock.json ]]; then ejecutar_como_cesfam npm ci; else ejecutar_como_cesfam npm install; fi
ejecutar_como_cesfam env VITE_API_URL=/api npm run build
chmod -R o+rX "$APP/frontend/dist"

paso "Base de datos"
ADMIN_URL="$(cat /root/.cesfam_admin_url)"
cd "$APP/backend"
TABLAS="f"
EXISTE="$(runuser -u postgres -- psql -tAc "SELECT 1 FROM pg_database WHERE datname = '$BD'" 2>/dev/null || true)"
if [[ "$EXISTE" == "1" ]]; then
  TABLAS="$(runuser -u postgres -- psql -d "$BD" -tAc "SELECT to_regclass('public.usuario') IS NOT NULL" 2>/dev/null || echo f)"
fi
if [[ "$TABLAS" == "t" && "$REINICIAR_BD" == "no" ]]; then
  echo "La base de datos ya tiene tablas: se conserva (use --reiniciar-bd para dejarla de nuevo con los datos de demostración)."
elif [[ "$TABLAS" == "t" ]]; then
  systemctl stop cesfam-api 2>/dev/null || true
  ejecutar_como_cesfam env DATABASE_ADMIN_URL="$ADMIN_URL" npm run db:crear -- --forzar
else
  ejecutar_como_cesfam env DATABASE_ADMIN_URL="$ADMIN_URL" npm run db:crear
fi

paso "Servicio de la API (se enciende solo al iniciar el servidor)"
install -m 644 "$APP/deploy/cesfam-api.service" /etc/systemd/system/cesfam-api.service
systemctl daemon-reload
systemctl enable cesfam-api >/dev/null
systemctl restart cesfam-api

paso "Caddy: HTTPS para $DOMINIO"
sed "s/__DOMINIO__/$DOMINIO/g" "$APP/deploy/Caddyfile" > /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
systemctl enable --now caddy
systemctl reload caddy || systemctl restart caddy

paso "Respaldo diario de la base de datos (02:30)"
install -m 755 "$APP/deploy/respaldo.sh" /usr/local/bin/cesfam-respaldo
echo '30 2 * * * root /usr/local/bin/cesfam-respaldo >> /var/log/cesfam-respaldo.log 2>&1' > /etc/cron.d/cesfam-respaldo
chmod 644 /etc/cron.d/cesfam-respaldo
/usr/local/bin/cesfam-respaldo

paso "Comprobación final"
for _ in $(seq 1 30); do curl -fsS http://127.0.0.1:3001/api/salud >/dev/null 2>&1 && break; sleep 1; done
curl -fsS http://127.0.0.1:3001/api/salud >/dev/null 2>&1 || { journalctl -u cesfam-api -n 30 --no-pager; fallar "La API no responde."; }
echo "API: responde."
CODIGO="000"
for _ in $(seq 1 24); do
  CODIGO="$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMINIO/api/salud" || true)"
  [[ "$CODIGO" == "200" ]] && break
  sleep 5
done
if [[ "$CODIGO" == "200" ]]; then
  echo "HTTPS: https://$DOMINIO responde."
else
  echo "AVISO: https://$DOMINIO todavía no responde (código $CODIGO)."
  echo "       Revise que el dominio apunte a la IP elástica y que el grupo de seguridad deje abiertos los puertos 80 y 443."
  echo "       Detalle:  sudo journalctl -u caddy -n 40 --no-pager"
fi

echo
echo "Listo. Abra https://$DOMINIO"
echo "Cuentas de demostración (clave ClaveDemo2026): subdireccion@demo.cl, directora@demo.cl, gestor@demo.cl, jefe.matronas@demo.cl"
echo "Revisar el estado cuando quiera:  sudo bash $APP/deploy/verificar.sh"
