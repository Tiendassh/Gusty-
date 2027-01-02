#!/usr/bin/env bash
set -Eeuo pipefail

REPO='https://github.com/Tiendassh/Gusty-.git'
BRANCH='afinidad-nocturna-light-demo'
APP_DIR='/opt/afinidad-nocturna-miniapp'
SERVICE='afinidad-nocturna-miniapp.service'
ENV_FILE='/etc/afinidad-nocturna.env'
PORT='8013'
TMP_DIR="$(mktemp -d /opt/afinidad-miniapp-update.XXXXXX)"
BACKUP_DIR="${APP_DIR}.backup.$(date +%Y%m%d-%H%M%S)"
WAS_STOPPED=0
cleanup(){ rm -rf "$TMP_DIR"; }
rollback_on_error(){
  status=$?
  if (( status != 0 )) && (( WAS_STOPPED )) && [[ -d "$BACKUP_DIR" ]]; then
    echo 'Falló la actualización; restaurando la versión anterior...'
    systemctl stop "$SERVICE" >/dev/null 2>&1 || true
    rm -rf "$APP_DIR"
    mv "$BACKUP_DIR" "$APP_DIR"
    systemctl daemon-reload >/dev/null 2>&1 || true
    systemctl start "$SERVICE" >/dev/null 2>&1 || true
  fi
  cleanup
  exit "$status"
}
trap rollback_on_error EXIT

if [[ $EUID -ne 0 ]]; then echo 'ERROR: ejecutá como root.'; exit 1; fi
for cmd in git node npm systemctl curl python3; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "ERROR: falta $cmd."; exit 1; }
done
[[ -d "$APP_DIR" ]] || { echo "ERROR: no existe $APP_DIR; no se modifica nada."; exit 1; }
systemctl cat "$SERVICE" >/dev/null 2>&1 || { echo "ERROR: no existe el servicio $SERVICE."; exit 1; }
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
(( NODE_MAJOR >= 22 )) || { echo 'ERROR: se necesita Node.js 22 o superior.'; exit 1; }

echo '[1/5] Descargando la versión segura desde GitHub...'
git clone --depth 1 --single-branch --branch "$BRANCH" "$REPO" "$TMP_DIR/app"
cd "$TMP_DIR/app"
[[ -f package-lock.json && -f package.json && -f server.ts ]] || { echo 'ERROR: faltan archivos esenciales.'; exit 1; }

echo '[2/5] Preparando escucha local y compilando sin detener la versión actual...'
python3 - <<'PY'
from pathlib import Path
p=Path('server.ts')
s=p.read_text(encoding='utf-8')
old='.listen(port, () => {'
new=".listen(port, '127.0.0.1', () => {"
if new not in s:
    if old not in s:
        raise SystemExit('No se reconoce listen() en server.ts; cancelado.')
    p.write_text(s.replace(old,new,1), encoding='utf-8')
PY
npm ci --no-audit --no-fund
PORT="$PORT" npm run build

echo '[3/5] Guardando configuración privada y preparando actualización...'
if [[ ! -f "$ENV_FILE" ]]; then install -m 600 /dev/null "$ENV_FILE"; fi
chmod 600 "$ENV_FILE"
systemctl stop "$SERVICE"
WAS_STOPPED=1
mv "$APP_DIR" "$BACKUP_DIR"
mv "$TMP_DIR/app" "$APP_DIR"
chown -R afinidadapp:afinidadapp "$APP_DIR"

cat > "/etc/systemd/system/$SERVICE" <<UNIT
[Unit]
Description=Afinidad Nocturna Telegram Mini App
After=network-online.target
Wants=network-online.target
[Service]
Type=simple
User=afinidadapp
Group=afinidadapp
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
Environment=PORT=$PORT
EnvironmentFile=-$ENV_FILE
ExecStart=$(command -v node) server.ts
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true
[Install]
WantedBy=multi-user.target
UNIT

echo '[4/5] Reiniciando el servicio...'
systemctl daemon-reload
systemctl enable "$SERVICE" >/dev/null
systemctl start "$SERVICE"

echo '[5/5] Comprobando la respuesta local...'
for i in $(seq 1 20); do
  if curl --silent --show-error --fail --max-time 2 "http://127.0.0.1:$PORT/" >/dev/null; then
    echo 'ACTUALIZACIÓN OK: la Mini App responde en el puerto 8013.'
    WAS_STOPPED=0
    echo "Respaldo anterior: $BACKUP_DIR"
    echo 'La configuración privada permanece en /etc/afinidad-nocturna.env.'
    systemctl --no-pager --full status "$SERVICE" | sed -n '1,12p'
    exit 0
  fi
  sleep 1
done

echo 'ERROR: la nueva versión no respondió. Intentando restaurar la versión anterior...'
systemctl stop "$SERVICE" || true
rm -rf "$APP_DIR"
if [[ -d "$BACKUP_DIR" ]]; then mv "$BACKUP_DIR" "$APP_DIR"; fi
systemctl daemon-reload
systemctl start "$SERVICE" || true
journalctl -u "$SERVICE" -n 40 --no-pager || true
exit 1
