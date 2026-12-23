#!/usr/bin/env bash
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
SERVICE_NAME="cami-profile-studio"
PORT_VALUE="${PORT:-8787}"
ST_URL="${SILLYTAVERN_URL:-http://127.0.0.1:8010}"
DATA_DIR="${SILLYTAVERN_DATA_DIR:-/opt/sillytavern-2/data}"
command -v node >/dev/null 2>&1 || { echo "Falta Node.js."; exit 1; }
node -e "if(Number(process.versions.node.split('.')[0])<20)process.exit(1)" || { echo "Se requiere Node.js 20 o superior."; exit 1; }
mkdir -p "$APP_DIR/backups"
if [ ! -s "$APP_DIR/.cami-token" ]; then
  if command -v openssl >/dev/null 2>&1; then openssl rand -base64 32 | tr -d '\n' > "$APP_DIR/.cami-token"; else node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))" > "$APP_DIR/.cami-token"; fi
  chmod 600 "$APP_DIR/.cami-token"
fi
TOKEN="$(cat "$APP_DIR/.cami-token")"
cat > "/etc/systemd/system/$SERVICE_NAME.service" <<UNIT
[Unit]
Description=Cami Profile Studio
After=network.target sillytavern-2.service
Wants=sillytavern-2.service

[Service]
Type=simple
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
Environment=PORT=$PORT_VALUE
Environment=HOST=0.0.0.0
Environment=SILLYTAVERN_URL=$ST_URL
Environment=SILLYTAVERN_DATA_DIR=$DATA_DIR
Environment=CAMI_STUDIO_TOKEN=$TOKEN
ExecStart=$(command -v node) $APP_DIR/server.mjs
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now "$SERVICE_NAME"
sleep 1
systemctl --no-pager --full status "$SERVICE_NAME" | sed -n '1,12p'
echo
echo "URL local: http://127.0.0.1:$PORT_VALUE"
echo "CLAVE PRIVADA (guardala; la vas a ingresar al abrir el panel):"
echo "$TOKEN"
